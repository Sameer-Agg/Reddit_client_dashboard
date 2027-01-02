"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { notifyUser } from "@/features/notifications/service";
import { sanitizePlainText } from "@/lib/sanitize";
import { err, ok, type ActionResult } from "@/lib/errors";
import { createAccountActivitySchema } from "@/features/accounts/schemas";

export async function createAccountActivityAction(input: {
  projectId: string;
  contributorId: string;
  activityType: string;
  subreddit: string;
  summary: string;
  liveUrl?: string;
  status: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createAccountActivitySchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please check the activity details."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: project } = await admin
    .from("projects")
    .select("id, client_id")
    .eq("id", parsed.data.projectId)
    .maybeSingle<{ id: string; client_id: string }>();

  if (!project) {
    return err("NOT_FOUND", "Project not found.");
  }

  const { data: created, error } = await admin
    .from("account_activities")
    .insert({
      project_id: project.id,
      contributor_id: parsed.data.contributorId,
      activity_type: parsed.data.activityType,
      subreddit: sanitizePlainText(parsed.data.subreddit),
      summary: sanitizePlainText(parsed.data.summary),
      live_url: parsed.data.liveUrl?.trim() || null,
      status: parsed.data.status,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !created) {
    return err("INTERNAL_ERROR", error?.message || "Failed to log activity.");
  }

  await logAuditEvent({
    actorId: adminId,
    action: "account_activity.created",
    entityType: "account_activity",
    entityId: created.id,
    metadata: {
      project_id: project.id,
      contributor_id: parsed.data.contributorId,
      subreddit: parsed.data.subreddit,
      activity_type: parsed.data.activityType,
    },
  });

  await notifyUser({
    userId: project.client_id,
    type: "account_activity",
    title: `New ${parsed.data.activityType} logged in ${parsed.data.subreddit}`,
    body: parsed.data.summary.slice(0, 120),
    link: "/portal/accounts",
  });

  revalidatePath("/admin");
  revalidatePath("/portal");
  revalidatePath("/portal/accounts");
  return ok({ id: created.id });
}

export async function deleteAccountActivityAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("account_activities")
    .delete()
    .eq("id", id);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "account_activity.deleted",
    entityType: "account_activity",
    entityId: id,
    metadata: {},
  });

  revalidatePath("/admin");
  revalidatePath("/portal/accounts");
  return ok({ id });
}
