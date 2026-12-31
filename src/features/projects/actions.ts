"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { sanitizePlainText } from "@/lib/sanitize";
import { err, ok, type ActionResult } from "@/lib/errors";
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
