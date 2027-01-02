"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAuth, requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { notifyAdmins, notifyUser } from "@/features/notifications/service";
import { sanitizePlainText } from "@/lib/sanitize";
import { err, ok, type ActionResult } from "@/lib/errors";
import {
  createAdminTaskSchema,
  createClientTaskSchema,
  createTaskUploadSchema,
  getTaskFileExt,
  updateAdminTaskProgressSchema,
} from "@/features/tasks/schemas";
import { computeGuaranteeWindow } from "@/features/tasks/guarantee";

export async function createTaskUploadUrlAction(input: {
  projectId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}): Promise<ActionResult<{ path: string; signedUrl: string; token: string }>> {
  const { userId, profile } = await requireAuth();
  const parsed = createTaskUploadSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid file."
    );
  }

  const admin = createSupabaseAdminClient();
  if (profile.role !== "admin") {
    const { data: proj } = await admin
      .from("projects")
      .select("id")
      .eq("id", parsed.data.projectId)
      .eq("client_id", userId)
      .maybeSingle();

    if (!proj) {
      return err("FORBIDDEN", "You do not have access to this campaign.");
    }
  }

  const ext = getTaskFileExt(parsed.data.mimeType);
  const objectPath = `${parsed.data.projectId}/tasks/${crypto.randomUUID()}.${ext}`;

  const { data, error } = await admin.storage
    .from("chat-attachments")
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    return err("INTERNAL_ERROR", error?.message || "Failed to prepare upload.");
  }

  return ok({
    path: objectPath,
    signedUrl: data.signedUrl,
    token: data.token,
  });
}

export async function createClientTaskAction(input: {
  projectId: string;
  taskType: string;
  title: string;
  subreddit?: string;
  details?: string;
  attachmentPath?: string;
  attachmentName?: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId, profile } = await requireRole("client");

  const parsed = createClientTaskSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please check your task details."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: proj } = await admin
    .from("projects")
    .select("id, brand_name")
    .eq("id", parsed.data.projectId)
    .eq("client_id", userId)
    .maybeSingle<{ id: string; brand_name: string }>();

  if (!proj) {
    return err("FORBIDDEN", "Campaign not found.");
  }

  const attachmentPath = parsed.data.attachmentPath?.trim() || null;
  if (
    attachmentPath &&
    (!attachmentPath.startsWith(`${proj.id}/tasks/`) ||
      attachmentPath.includes(".."))
  ) {
    return err("FORBIDDEN", "Invalid attachment path.");
  }

  const { data: created, error } = await admin
    .from("project_tasks")
    .insert({
      project_id: proj.id,
      created_by: userId,
      task_type: parsed.data.taskType,
      title: sanitizePlainText(parsed.data.title),
      subreddit: parsed.data.subreddit
        ? sanitizePlainText(parsed.data.subreddit)
        : null,
      details: parsed.data.details
        ? sanitizePlainText(parsed.data.details)
        : null,
      attachment_path: attachmentPath,
      attachment_name: parsed.data.attachmentName
        ? sanitizePlainText(parsed.data.attachmentName)
        : null,
      status: "submitted",
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !created) {
    return err("INTERNAL_ERROR", error?.message || "Failed to save task.");
  }

  await notifyAdmins({
    type: "task_submitted",
    title: `New task/idea from ${profile.name}`,
    body: parsed.data.title,
    link: `/admin/projects/${proj.id}`,
  });

  revalidatePath("/portal");
  revalidatePath("/portal/tasks");
  revalidatePath("/admin");
  revalidatePath(`/admin/projects/${proj.id}`);
  return ok({ id: created.id });
}

export async function updateAdminTaskProgressAction(input: {
  taskId: string;
  status: string;
  contributorId?: string;
  adminNote?: string;
  liveUrl?: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = updateAdminTaskProgressSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid task update."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: task } = await admin
    .from("project_tasks")
    .select(
      "id, project_id, title, task_type, subreddit, status, contributor_id, guarantee_started_at, guarantee_expires_at, redo_count, projects!project_tasks_project_id_fkey(client_id)"
    )
    .eq("id", parsed.data.taskId)
    .maybeSingle<{
      id: string;
      project_id: string;
      title: string;
      task_type: string;
      subreddit: string | null;
      status: string;
      contributor_id: string | null;
      guarantee_started_at: string | null;
      guarantee_expires_at: string | null;
      redo_count: number | null;
      projects: { client_id: string } | null;
    }>();

  if (!task) {
    return err("NOT_FOUND", "Task not found.");
  }

  const now = new Date();
  const nextStatus = parsed.data.status;
  const resolvedContributorId =
    parsed.data.contributorId?.trim() || task.contributor_id || null;
  const cleanLiveUrl = parsed.data.liveUrl?.trim() || null;

  const updatePayload: Record<string, unknown> = {
    status: nextStatus,
    contributor_id: resolvedContributorId,
    admin_note: parsed.data.adminNote
      ? sanitizePlainText(parsed.data.adminNote)
      : null,
    live_url: cleanLiveUrl,
  };

  if (nextStatus === "completed") {
    // Start (or restart on redo) the 7-day guarantee timer when marked Done
    const shouldStartNewTimer =
      !task.guarantee_started_at || task.status === "removed";
    if (shouldStartNewTimer) {
      const win = computeGuaranteeWindow(now);
      updatePayload.guarantee_started_at = win.startedAt;
      updatePayload.guarantee_expires_at = win.expiresAt;
    }
    if (task.status === "removed") {
      updatePayload.redo_count = (task.redo_count ?? 0) + 1;
      updatePayload.removed_within_guarantee = false;
    }
  } else if (nextStatus === "removed") {
    const expMs = task.guarantee_expires_at
      ? new Date(task.guarantee_expires_at).getTime()
      : 0;
    updatePayload.removed_within_guarantee = expMs > now.getTime();
  }

  const { error } = await admin
    .from("project_tasks")
    .update(updatePayload)
    .eq("id", task.id);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  // If completed with a Reddit account selected, also record in account_activities
  if (nextStatus === "completed" && resolvedContributorId) {
    await admin.from("account_activities").insert({
      project_id: task.project_id,
      contributor_id: resolvedContributorId,
      activity_type: task.task_type === "post_idea" ? "post" : "comment",
      subreddit: task.subreddit?.trim() || "r/reddit",
      summary: task.title,
      live_url: cleanLiveUrl,
      status: "published",
    });
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project_task.updated",
    entityType: "project_task",
    entityId: task.id,
    metadata: {
      project_id: task.project_id,
      status: nextStatus,
    },
  });

  if (task.projects?.client_id) {
    const notifTitle =
      nextStatus === "completed"
        ? `Done (7-day guarantee started): ${task.title}`
        : nextStatus === "removed" && updatePayload.removed_within_guarantee
          ? `Removed within 7d guarantee (Redo covered): ${task.title}`
          : `Task updated: ${task.title}`;

    await notifyUser({
      userId: task.projects.client_id,
      type: "task_updated",
      title: notifTitle,
      body: `Status: ${nextStatus.replace("_", " ")}`,
      link: "/portal/tasks",
    });
  }

  revalidatePath("/portal");
  revalidatePath("/portal/tasks");
  revalidatePath("/portal/accounts");
  revalidatePath("/admin");
  revalidatePath("/admin/work");
  revalidatePath(`/admin/projects/${task.project_id}`);
  return ok({ id: task.id });
}

export async function createAdminTaskAction(input: {
  projectId: string;
  taskType: string;
  title: string;
  subreddit?: string;
  contributorId?: string;
  status?: string;
  adminNote?: string;
  liveUrl?: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createAdminTaskSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please check the task details."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: proj } = await admin
    .from("projects")
    .select("id, client_id, brand_name")
    .eq("id", parsed.data.projectId)
    .maybeSingle<{ id: string; client_id: string; brand_name: string }>();

  if (!proj) {
    return err("NOT_FOUND", "Client campaign not found.");
  }

  const now = new Date();
  const isDone = parsed.data.status === "completed";
  const win = isDone ? computeGuaranteeWindow(now) : null;
  const resolvedContributorId = parsed.data.contributorId?.trim() || null;
  const cleanLiveUrl = parsed.data.liveUrl?.trim() || null;

  const { data: created, error } = await admin
    .from("project_tasks")
    .insert({
      project_id: proj.id,
      created_by: adminId,
      task_type: parsed.data.taskType,
      title: sanitizePlainText(parsed.data.title),
      subreddit: parsed.data.subreddit
        ? sanitizePlainText(parsed.data.subreddit)
        : null,
      contributor_id: resolvedContributorId,
      status: parsed.data.status,
      admin_note: parsed.data.adminNote
        ? sanitizePlainText(parsed.data.adminNote)
        : null,
      live_url: cleanLiveUrl,
      guarantee_started_at: win?.startedAt ?? null,
      guarantee_expires_at: win?.expiresAt ?? null,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !created) {
    return err("INTERNAL_ERROR", error?.message || "Failed to log work.");
  }

  if (isDone && resolvedContributorId) {
    await admin.from("account_activities").insert({
      project_id: proj.id,
      contributor_id: resolvedContributorId,
      activity_type: parsed.data.taskType === "post_idea" ? "post" : "comment",
      subreddit: parsed.data.subreddit?.trim() || "r/reddit",
      summary: sanitizePlainText(parsed.data.title),
      live_url: cleanLiveUrl,
      status: "published",
    });
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project_task.admin_created",
    entityType: "project_task",
    entityId: created.id,
    metadata: {
      project_id: proj.id,
      status: parsed.data.status,
    },
  });

  await notifyUser({
    userId: proj.client_id,
    type: "task_updated",
    title: isDone
      ? `Completed (7-day guarantee started): ${parsed.data.title}`
      : `New task logged: ${parsed.data.title}`,
    body: parsed.data.subreddit || proj.brand_name,
    link: "/portal/tasks",
  });

  revalidatePath("/portal");
  revalidatePath("/portal/tasks");
  revalidatePath("/portal/accounts");
  revalidatePath("/admin");
  revalidatePath("/admin/work");
  revalidatePath(`/admin/projects/${proj.id}`);
  return ok({ id: created.id });
}
