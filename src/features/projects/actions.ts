"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { sanitizePlainText } from "@/lib/sanitize";
import { err, ok, type ActionResult } from "@/lib/errors";
import { isProjectReadyToReleaseUnusedAccounts } from "@/features/tasks/guarantee";
import {
  assignBrandAccountSchema,
  assignContributorSchema,
  createInternalNoteSchema,
  unassignBrandAccountSchema,
  unassignContributorSchema,
  updateProjectStatusSchema,
} from "@/features/projects/schemas";

export async function updateProjectStatusAction(input: {
  projectId: string;
  status: string;
}): Promise<ActionResult<{ projectId: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updateProjectStatusSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid project status.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("projects")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.projectId);

  if (error) return err("INTERNAL_ERROR", error.message);

  await logAuditEvent({
    actorId: adminId,
    action: "project.status_updated",
    entityType: "project",
    entityId: parsed.data.projectId,
    metadata: { status: parsed.data.status },
  });

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  revalidatePath("/admin/projects");
  return ok({ projectId: parsed.data.projectId });
}

export async function assignContributorAction(input: {
  projectId: string;
  contributorId: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = assignContributorSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Select a valid contributor.");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("assignments")
    .insert({
      project_id: parsed.data.projectId,
      contributor_id: parsed.data.contributorId,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return err(
      "CONFLICT",
      error?.code === "23505"
        ? "Contributor is already assigned to this project."
        : error?.message || "Failed to assign contributor."
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project.contributor_assigned",
    entityType: "assignment",
    entityId: data.id,
    metadata: {
      project_id: parsed.data.projectId,
      contributor_id: parsed.data.contributorId,
    },
  });

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  return ok({ id: data.id });
}

/**
 * Assign one of a client's official Reddit brand accounts to a project so it can be
 * used for that campaign and shown in the client portal.
 */
export async function assignBrandAccountAction(input: {
  projectId: string;
  brandAccountId: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = assignBrandAccountSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Select a valid brand account.");
  }

  const admin = createSupabaseAdminClient();
  const { data: project } = await admin
    .from("projects")
    .select("client_id")
    .eq("id", parsed.data.projectId)
    .single<{ client_id: string }>();

  if (!project) {
    return err("NOT_FOUND", "Project not found.");
  }

  const { data: brandAccount } = await admin
    .from("brand_accounts")
    .select("id, client_id")
    .eq("id", parsed.data.brandAccountId)
    .single<{ id: string; client_id: string }>();

  if (!brandAccount || brandAccount.client_id !== project.client_id) {
    return err(
      "FORBIDDEN",
      "That Reddit account does not belong to this project's client."
    );
  }

  const { data, error } = await admin
    .from("project_brand_accounts")
    .insert({
      project_id: parsed.data.projectId,
      brand_account_id: parsed.data.brandAccountId,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return err(
      "CONFLICT",
      error?.code === "23505"
        ? "That Reddit account is already assigned to this project."
        : error?.message || "Failed to assign Reddit account."
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project.brand_account_assigned",
    entityType: "project",
    entityId: parsed.data.projectId,
    metadata: {
      brand_account_id: parsed.data.brandAccountId,
      assignment_id: data.id,
    },
  });

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  return ok({ id: data.id });
}

export async function unassignBrandAccountAction(input: {
  projectId: string;
  brandAccountId: string;
}): Promise<ActionResult<{ brandAccountId: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = unassignBrandAccountSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid Reddit account assignment.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("project_brand_accounts")
    .delete()
    .eq("project_id", parsed.data.projectId)
    .eq("brand_account_id", parsed.data.brandAccountId);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project.brand_account_unassigned",
    entityType: "project",
    entityId: parsed.data.projectId,
    metadata: { brand_account_id: parsed.data.brandAccountId },
  });

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  return ok({ brandAccountId: parsed.data.brandAccountId });
}

export async function unassignContributorAction(input: {
  assignmentId: string;
  projectId: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = unassignContributorSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid assignment.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("assignments")
    .delete()
    .eq("id", parsed.data.assignmentId);

  if (error) return err("INTERNAL_ERROR", error.message);

  await logAuditEvent({
    actorId: adminId,
    action: "project.contributor_unassigned",
    entityType: "assignment",
    entityId: parsed.data.assignmentId,
    metadata: { project_id: parsed.data.projectId },
  });

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  return ok({ id: parsed.data.assignmentId });
}

export async function createInternalNoteAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createInternalNoteSchema.safeParse({
    projectId: formData.get("projectId"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid note."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("internal_notes")
    .insert({
      project_id: parsed.data.projectId,
      author_id: adminId,
      body: sanitizePlainText(parsed.data.body),
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return err("INTERNAL_ERROR", error?.message || "Failed to add note.");
  }

  await logAuditEvent({
    actorId: adminId,
    action: "internal_note.created",
    entityType: "internal_note",
    entityId: data.id,
    metadata: { project_id: parsed.data.projectId },
  });

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  return ok({ id: data.id });
}

/** Replace the assigned Reddit accounts on a project in one click. */
export async function setProjectAccountsAction(input: {
  projectId: string;
  contributorIds: string[];
}): Promise<ActionResult<{ projectId: string; count: number }>> {
  const { userId: adminId } = await requireRole("admin");
  const projectId = input.projectId;
  const uniqueIds = [...new Set(input.contributorIds.filter(Boolean))];

  const admin = createSupabaseAdminClient();

  // Enforce exclusive assignment: block accounts already assigned to another client project
  if (uniqueIds.length > 0) {
    const { data: conflicts, error: conflictErr } = await admin
      .from("assignments")
      .select("contributor_id, project_id")
      .in("contributor_id", uniqueIds)
      .neq("project_id", projectId);

    if (conflictErr) return err("INTERNAL_ERROR", conflictErr.message);
    if (conflicts && conflicts.length > 0) {
      return err(
        "CONFLICT",
        "One or more selected accounts are already assigned to another client."
      );
    }
  }

  const { error: delErr } = await admin
    .from("assignments")
    .delete()
    .eq("project_id", projectId);

  if (delErr) return err("INTERNAL_ERROR", delErr.message);

  if (uniqueIds.length > 0) {
    const { error: insErr } = await admin.from("assignments").insert(
      uniqueIds.map((contributorId) => ({
        project_id: projectId,
        contributor_id: contributorId,
      }))
    );
    if (insErr) return err("INTERNAL_ERROR", insErr.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project.accounts_updated",
    entityType: "project",
    entityId: projectId,
    metadata: { contributor_ids: uniqueIds, count: uniqueIds.length },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/portal");
  return ok({ projectId, count: uniqueIds.length });
}

export async function releaseUnusedAccountsForProject(
  projectId: string
): Promise<{ releasedCount: number; ready: boolean }> {
  const admin = createSupabaseAdminClient();

  const [tasksRes, assignsRes, delivRes, actRes] = await Promise.all([
    admin
      .from("project_tasks")
      .select("status, guarantee_expires_at, contributor_id")
      .eq("project_id", projectId),
    admin
      .from("assignments")
      .select("id, contributor_id")
      .eq("project_id", projectId),
    admin
      .from("deliverables")
      .select("contributor_id")
      .eq("project_id", projectId),
    admin
      .from("account_activities")
      .select("contributor_id")
      .eq("project_id", projectId),
  ]);

  const tasks = (tasksRes.data ?? []) as Array<{
    status: string;
    guarantee_expires_at: string | null;
    contributor_id: string | null;
  }>;

  const ready = isProjectReadyToReleaseUnusedAccounts({ tasks });
  if (!ready) {
    return { releasedCount: 0, ready: false };
  }

  const assignments = (assignsRes.data ?? []) as Array<{
    id: string;
    contributor_id: string;
  }>;
  if (assignments.length === 0) {
    return { releasedCount: 0, ready: true };
  }

  const usedIds = new Set<string>();
  for (const t of tasks) {
    if (t.contributor_id) usedIds.add(t.contributor_id);
  }
  for (const d of (delivRes.data ?? []) as Array<{ contributor_id: string | null }>) {
    if (d.contributor_id) usedIds.add(d.contributor_id);
  }
  for (const a of (actRes.data ?? []) as Array<{ contributor_id: string | null }>) {
    if (a.contributor_id) usedIds.add(a.contributor_id);
  }

  const unusedAssignments = assignments.filter(
    (a) => !usedIds.has(a.contributor_id)
  );
  if (unusedAssignments.length === 0) {
    return { releasedCount: 0, ready: true };
  }

  const unusedContribIds = unusedAssignments.map((a) => a.contributor_id);
  await admin
    .from("assignments")
    .delete()
    .in(
      "id",
      unusedAssignments.map((a) => a.id)
    );

  // Set released accounts back to 'active' if not assigned to another project
  const { data: stillAssigned } = await admin
    .from("assignments")
    .select("contributor_id")
    .in("contributor_id", unusedContribIds);

  const stillSet = new Set(
    ((stillAssigned ?? []) as Array<{ contributor_id: string }>).map(
      (r) => r.contributor_id
    )
  );
  const toFree = unusedContribIds.filter((id) => !stillSet.has(id));
  if (toFree.length > 0) {
    await admin
      .from("contributors")
      .update({ status: "active" })
      .in("id", toFree)
      .eq("status", "in_use");
  }

  return { releasedCount: unusedAssignments.length, ready: true };
}

export async function releaseUnusedAccountsAction(
  projectId: string
): Promise<ActionResult<{ releasedCount: number }>> {
  const { userId: adminId } = await requireRole("admin");
  const { releasedCount, ready } =
    await releaseUnusedAccountsForProject(projectId);

  if (!ready) {
    return err(
      "CONFLICT",
      "Unused accounts can be released once all tasks are completed and all 7-day guarantee timers have ended."
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project.unused_accounts_released",
    entityType: "project",
    entityId: projectId,
    metadata: { released_count: releasedCount },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/portal/accounts");
  return ok({ releasedCount });
}
