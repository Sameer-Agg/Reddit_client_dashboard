"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { notifyAdmins, notifyUser } from "@/features/notifications/service";
import { sanitizePlainText } from "@/lib/sanitize";
import { err, ok, type ActionResult } from "@/lib/errors";
import {
  canMarkPublished,
  isValidStatusTransition,
} from "@/features/deliverables/status";
import {
  clientReviewSchema,
  createDeliverableSchema,
  transitionDeliverableSchema,
  updateDeliverableSchema,
  updatePublisherSchema,
} from "@/features/deliverables/schemas";
import type { DeliverableRow } from "@/types/database";

export async function createDeliverableAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createDeliverableSchema.safeParse({
    projectId: formData.get("projectId"),
    type: formData.get("type"),
    subreddit: formData.get("subreddit"),
    publisherType: formData.get("publisherType"),
    publisherId: formData.get("publisherId"),
    dueDate: formData.get("dueDate"),
    draft: formData.get("draft"),
    disclosureText: formData.get("disclosureText"),
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid deliverable details.",
      parsed.error.flatten().fieldErrors
    );
  }

  const admin = createSupabaseAdminClient();
  const { projectId, publisherType, publisherId } = parsed.data;

  // Verify publisher ownership/assignment
  if (publisherType === "contributor") {
    const { data: assign } = await admin
      .from("assignments")
      .select("id")
      .eq("project_id", projectId)
      .eq("contributor_id", publisherId)
      .maybeSingle();
    if (!assign) {
      return err(
        "VALIDATION_ERROR",
        "Assign this contributor to the project before creating deliverables for them."
      );
    }
  } else {
    const { data: project } = await admin
      .from("projects")
      .select("client_id")
      .eq("id", projectId)
      .single<{ client_id: string }>();

    const { data: ba } = await admin
      .from("brand_accounts")
      .select("id, client_id")
      .eq("id", publisherId)
      .single<{ id: string; client_id: string }>();

    if (!project || !ba || ba.client_id !== project.client_id) {
      return err(
        "FORBIDDEN",
        "Brand account does not belong to this project's client."
      );
    }
  }

  const { data: created, error } = await admin
    .from("deliverables")
    .insert({
      project_id: projectId,
      type: parsed.data.type,
      subreddit: parsed.data.subreddit,
      publisher_type: publisherType,
      contributor_id: publisherType === "contributor" ? publisherId : null,
      brand_account_id: publisherType === "brand_account" ? publisherId : null,
      due_date: parsed.data.dueDate || null,
      draft: parsed.data.draft ? sanitizePlainText(parsed.data.draft) : null,
      disclosure_text: parsed.data.disclosureText
        ? sanitizePlainText(parsed.data.disclosureText)
        : null,
      status: "queued",
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !created) {
    const msg = error?.message ?? "Failed to create deliverable.";
    if (msg.toLowerCase().includes("quota exceeded")) {
      return err("QUOTA_EXCEEDED", msg);
    }
    return err("INTERNAL_ERROR", msg);
  }

  await admin.from("deliverable_events").insert({
    deliverable_id: created.id,
    actor_id: adminId,
    from_status: null,
    to_status: "queued",
    note: "Deliverable queued",
  });

  await logAuditEvent({
    actorId: adminId,
    action: "deliverable.created",
    entityType: "deliverable",
    entityId: created.id,
    metadata: {
      project_id: projectId,
      type: parsed.data.type,
      subreddit: parsed.data.subreddit,
    },
  });

  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/portal");
  revalidatePath("/portal/deliverables");
  return ok({ id: created.id });
}

export async function updateDeliverableAction(input: {
  deliverableId: string;
  projectId: string;
  subreddit: string;
  dueDate?: string;
  draft?: string;
  disclosureText?: string;
  liveUrl?: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updateDeliverableSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid deliverable fields."
    );
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("deliverables")
    .update({
      subreddit: parsed.data.subreddit,
      due_date: parsed.data.dueDate || null,
      draft: parsed.data.draft ? sanitizePlainText(parsed.data.draft) : null,
      disclosure_text: parsed.data.disclosureText
        ? sanitizePlainText(parsed.data.disclosureText)
        : null,
      live_url: parsed.data.liveUrl || null,
    })
    .eq("id", parsed.data.deliverableId)
    .eq("project_id", parsed.data.projectId);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "deliverable.updated",
    entityType: "deliverable",
    entityId: parsed.data.deliverableId,
  });

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  revalidatePath("/portal/deliverables");
  return ok({ id: parsed.data.deliverableId });
}

/** Change which contributor or Reddit brand account is assigned to a deliverable. */
export async function updateDeliverablePublisherAction(input: {
  deliverableId: string;
  projectId: string;
  publisherType: "contributor" | "brand_account";
  publisherId: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updatePublisherSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid publisher."
    );
  }

  const admin = createSupabaseAdminClient();
  const { projectId, publisherType, publisherId } = parsed.data;

  if (publisherType === "contributor") {
    const { data: assign } = await admin
      .from("assignments")
      .select("id")
      .eq("project_id", projectId)
      .eq("contributor_id", publisherId)
      .maybeSingle();
    if (!assign) {
      return err(
        "VALIDATION_ERROR",
        "Assign this contributor to the project before assigning deliverables to them."
      );
    }
  } else {
    const { data: project } = await admin
      .from("projects")
      .select("client_id")
      .eq("id", projectId)
      .single<{ client_id: string }>();
    const { data: ba } = await admin
      .from("brand_accounts")
      .select("id, client_id")
      .eq("id", publisherId)
      .single<{ id: string; client_id: string }>();
    if (!project || !ba || ba.client_id !== project.client_id) {
      return err(
        "FORBIDDEN",
        "Reddit account does not belong to this project's client."
      );
    }
  }

  const { error } = await admin
    .from("deliverables")
    .update({
      publisher_type: publisherType,
      contributor_id: publisherType === "contributor" ? publisherId : null,
      brand_account_id: publisherType === "brand_account" ? publisherId : null,
    })
    .eq("id", parsed.data.deliverableId)
    .eq("project_id", projectId);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "deliverable.publisher_changed",
    entityType: "deliverable",
    entityId: parsed.data.deliverableId,
    metadata: { publisher_type: publisherType, publisher_id: publisherId },
  });

  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/portal/deliverables");
  revalidatePath("/portal");
  return ok({ id: parsed.data.deliverableId });
}

export async function transitionDeliverableStatusAction(input: {
  deliverableId: string;
  projectId: string;
  toStatus: string;
  note?: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = transitionDeliverableSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid transition request.");
  }

  const admin = createSupabaseAdminClient();
  const { data: current, error: fetchErr } = await admin
    .from("deliverables")
    .select("*")
    .eq("id", parsed.data.deliverableId)
    .eq("project_id", parsed.data.projectId)
    .single<DeliverableRow>();

  if (fetchErr || !current) {
    return err("NOT_FOUND", "Deliverable not found.");
  }

  if (!isValidStatusTransition(current.status, parsed.data.toStatus)) {
    return err(
      "INVALID_TRANSITION",
      `Cannot transition from ${current.status} to ${parsed.data.toStatus}.`
    );
  }

  if (parsed.data.toStatus === "published") {
    const check = canMarkPublished({
      disclosureText: current.disclosure_text,
      liveUrl: current.live_url,
    });
    if (!check.valid) {
      return err("VALIDATION_ERROR", check.reason);
    }
  }

  const { error: updateErr } = await admin
    .from("deliverables")
    .update({ status: parsed.data.toStatus })
    .eq("id", current.id);

  if (updateErr) {
    const msg = updateErr.message;
    if (msg.toLowerCase().includes("quota exceeded")) {
      return err("QUOTA_EXCEEDED", msg);
    }
    return err("INTERNAL_ERROR", msg);
  }

  await admin.from("deliverable_events").insert({
    deliverable_id: current.id,
    actor_id: adminId,
    from_status: current.status,
    to_status: parsed.data.toStatus,
    note: parsed.data.note ? sanitizePlainText(parsed.data.note) : null,
  });

  await logAuditEvent({
    actorId: adminId,
    action: "deliverable.status_changed",
    entityType: "deliverable",
    entityId: current.id,
    metadata: { from: current.status, to: parsed.data.toStatus },
  });

  if (
    parsed.data.toStatus === "client_review" ||
    parsed.data.toStatus === "published"
  ) {
    const { data: proj } = await admin
      .from("projects")
      .select("client_id, brand_name")
      .eq("id", parsed.data.projectId)
      .single<{ client_id: string; brand_name: string }>();

    if (proj) {
      await notifyUser({
        userId: proj.client_id,
        type: `deliverable.${parsed.data.toStatus}`,
        title:
          parsed.data.toStatus === "client_review"
            ? `Draft ready for review (${current.subreddit})`
            : `Deliverable published (${current.subreddit})`,
        body: `${proj.brand_name} — ${current.type} in ${current.subreddit}`,
        link: `/portal/deliverables?status=${parsed.data.toStatus}`,
      });
    }
  }

  revalidatePath(`/admin/projects/${parsed.data.projectId}`);
  revalidatePath("/portal");
  revalidatePath("/portal/deliverables");
  return ok({ id: current.id });
}

export async function clientReviewDeliverableAction(input: {
  deliverableId: string;
  decision: "approved" | "changes_requested";
  note?: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: clientId } = await requireRole("client");
  const parsed = clientReviewSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid review submission."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: deliverable } = await admin
    .from("deliverables")
    .select("*, projects!inner(id, client_id)")
    .eq("id", parsed.data.deliverableId)
    .single();

  if (!deliverable) {
    return err("NOT_FOUND", "Deliverable not found.");
  }

  const project = deliverable.projects as { id: string; client_id: string };
  if (project.client_id !== clientId) {
    return err("FORBIDDEN", "You do not have access to this deliverable.");
  }

  if (deliverable.status !== "client_review") {
    return err(
      "INVALID_TRANSITION",
      "Only deliverables in Client Review can be approved or sent back for changes."
    );
  }

  const { error: updateErr } = await admin
    .from("deliverables")
    .update({ status: parsed.data.decision })
    .eq("id", deliverable.id);

  if (updateErr) {
    return err("INTERNAL_ERROR", updateErr.message);
  }

  await admin.from("deliverable_events").insert({
    deliverable_id: deliverable.id,
    actor_id: clientId,
    from_status: "client_review",
    to_status: parsed.data.decision,
    note: parsed.data.note
      ? sanitizePlainText(parsed.data.note)
      : parsed.data.decision === "approved"
        ? "Approved by client"
        : null,
  });

  await notifyAdmins({
    type: `deliverable.${parsed.data.decision}`,
    title:
      parsed.data.decision === "approved"
        ? `Client approved ${deliverable.type} (${deliverable.subreddit})`
        : `Changes requested on ${deliverable.type} (${deliverable.subreddit})`,
    body: parsed.data.note ? sanitizePlainText(parsed.data.note) : null,
    link: `/admin/projects/${project.id}`,
  });

  revalidatePath("/portal");
  revalidatePath("/portal/deliverables");
  revalidatePath(`/admin/projects/${project.id}`);
  return ok({ id: deliverable.id as string });
}
