"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { err, ok, type ActionResult } from "@/lib/errors";
import {
  createOrderWithProjectSchema,
  createPackageSchema,
  splitCommaList,
  togglePackageActiveSchema,
  updateOrderPaymentSchema,
  updatePackageSchema,
  updateProjectPlanSchema,
} from "@/features/packages/schemas";
import type { PackageRow, ProjectRow } from "@/types/database";

export async function createPackageAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createPackageSchema.safeParse({
    name: formData.get("name"),
    postQuota: formData.get("postQuota"),
    commentQuota: formData.get("commentQuota"),
    priceDollars: formData.get("priceDollars"),
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid package details.",
      parsed.error.flatten().fieldErrors
    );
  }

  const priceCents = Math.round(parsed.data.priceDollars * 100);
  const admin = createSupabaseAdminClient();

  const { data, error } = await admin
    .from("packages")
    .insert({
      name: parsed.data.name,
      post_quota: parsed.data.postQuota,
      comment_quota: parsed.data.commentQuota,
      price_cents: priceCents,
      is_active: true,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return err(
      "CONFLICT",
      error?.code === "23505"
        ? "A package with that name already exists."
        : error?.message || "Failed to create package."
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "package.created",
    entityType: "package",
    entityId: data.id,
    metadata: {
      name: parsed.data.name,
      post_quota: parsed.data.postQuota,
      comment_quota: parsed.data.commentQuota,
      price_cents: priceCents,
    },
  });

  revalidatePath("/admin/packages");
  return ok({ id: data.id });
}

export async function togglePackageActiveAction(input: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = togglePackageActiveSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid package request.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("packages")
    .update({ is_active: parsed.data.isActive })
    .eq("id", parsed.data.id);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: parsed.data.isActive ? "package.activated" : "package.deactivated",
    entityType: "package",
    entityId: parsed.data.id,
  });

  revalidatePath("/admin/packages");
  return ok({ id: parsed.data.id });
}

export async function updatePackageAction(
  input: {
    id: string;
    name: string;
    postQuota: number;
    commentQuota: number;
    priceDollars: number;
  }
): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updatePackageSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid package details."
    );
  }

  const priceCents = Math.round(parsed.data.priceDollars * 100);
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("packages")
    .update({
      name: parsed.data.name,
      post_quota: parsed.data.postQuota,
      comment_quota: parsed.data.commentQuota,
      price_cents: priceCents,
    })
    .eq("id", parsed.data.id);

  if (error) {
    return err(
      "CONFLICT",
      error.code === "23505"
        ? "A package with that name already exists."
        : error.message
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "package.updated",
    entityType: "package",
    entityId: parsed.data.id,
    metadata: {
      name: parsed.data.name,
      post_quota: parsed.data.postQuota,
      comment_quota: parsed.data.commentQuota,
      price_cents: priceCents,
    },
  });

  revalidatePath("/admin/packages");
  return ok({ id: parsed.data.id });
}

/**
 * Change a project's plan. Updates the project's order snapshot (package name + quotas)
 * so both the admin workspace and the client portal show the new plan immediately.
 */
export async function updateProjectPlanAction(input: {
  projectId: string;
  packageId: string;
  postQuota: number;
  commentQuota: number;
}): Promise<ActionResult<{ projectId: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updateProjectPlanSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid plan details."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: project, error: projectErr } = await admin
    .from("projects")
    .select("id, order_id, client_id")
    .eq("id", parsed.data.projectId)
    .single<Pick<ProjectRow, "id" | "order_id" | "client_id">>();

  if (projectErr || !project) {
    return err("NOT_FOUND", "Project not found.");
  }

  const { data: pkg, error: pkgErr } = await admin
    .from("packages")
    .select("id, name")
    .eq("id", parsed.data.packageId)
    .single<Pick<PackageRow, "id" | "name">>();

  if (pkgErr || !pkg) {
    return err("NOT_FOUND", "Selected plan was not found.");
  }

  // Never allow shrinking a quota below work already allocated to the project.
  const { data: quotaRows } = await admin.rpc("get_project_quota_summary", {
    p_project_id: project.id,
  });
  const quota = Array.isArray(quotaRows)
    ? (quotaRows[0] as
        | { posts_used?: number; comments_used?: number }
        | undefined)
    : undefined;

  if (
    quota &&
    ((quota.posts_used ?? 0) > parsed.data.postQuota ||
      (quota.comments_used ?? 0) > parsed.data.commentQuota)
  ) {
    return err(
      "CONFLICT",
      `Cannot lower quotas below work already allocated (${quota.posts_used ?? 0} posts, ${quota.comments_used ?? 0} comments in progress).`
    );
  }

  const { error: orderErr } = await admin
    .from("orders")
    .update({
      package_id: pkg.id,
      package_name: pkg.name,
      post_quota: parsed.data.postQuota,
      comment_quota: parsed.data.commentQuota,
    })
    .eq("id", project.order_id);

  if (orderErr) {
    return err("INTERNAL_ERROR", orderErr.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "project.plan_updated",
    entityType: "project",
    entityId: project.id,
    metadata: {
      package_id: pkg.id,
      package_name: pkg.name,
      post_quota: parsed.data.postQuota,
      comment_quota: parsed.data.commentQuota,
    },
  });

  revalidatePath(`/admin/projects/${project.id}`);
  revalidatePath("/admin/projects");
  revalidatePath("/admin/packages");
  revalidatePath("/portal");
  revalidatePath("/portal/deliverables");
  return ok({ projectId: project.id });
}

/** Create an order (snapshotting package quotas & name) and spin up its 1:1 project. */
export async function createOrderAndProjectAction(
  _prevState: ActionResult<{ orderId: string; projectId: string }> | null,
  formData: FormData
): Promise<ActionResult<{ orderId: string; projectId: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createOrderWithProjectSchema.safeParse({
    clientId: formData.get("clientId"),
    packageId: formData.get("packageId"),
    source: formData.get("source") || "telegram",
    paymentStatus: formData.get("paymentStatus") || "paid",
    brandName: formData.get("brandName"),
    goals: formData.get("goals"),
    targetSubreddits: formData.get("targetSubreddits"),
    keywords: formData.get("keywords"),
    dosAndDonts: formData.get("dosAndDonts"),
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const admin = createSupabaseAdminClient();

  const { data: pkg, error: pkgErr } = await admin
    .from("packages")
    .select("*")
    .eq("id", parsed.data.packageId)
    .single<PackageRow>();

  if (pkgErr || !pkg) {
    return err("NOT_FOUND", "Selected package was not found.");
  }

  const { data: order, error: orderErr } = await admin
    .from("orders")
    .insert({
      client_id: parsed.data.clientId,
      package_id: pkg.id,
      package_name: pkg.name,
      post_quota: pkg.post_quota,
      comment_quota: pkg.comment_quota,
      source: parsed.data.source,
      payment_status: parsed.data.paymentStatus,
    })
    .select("id")
    .single<{ id: string }>();

  if (orderErr || !order) {
    return err("INTERNAL_ERROR", orderErr?.message || "Failed to create order.");
  }

  const { data: project, error: projectErr } = await admin
    .from("projects")
    .insert({
      client_id: parsed.data.clientId,
      order_id: order.id,
      brand_name: parsed.data.brandName,
      goals: parsed.data.goals || null,
      target_subreddits: splitCommaList(parsed.data.targetSubreddits),
      keywords: splitCommaList(parsed.data.keywords),
      dos_and_donts: parsed.data.dosAndDonts || null,
      status: "active",
    })
    .select("id")
    .single<{ id: string }>();

  if (projectErr || !project) {
    await admin.from("orders").delete().eq("id", order.id);
    return err(
      "INTERNAL_ERROR",
      projectErr?.message || "Failed to create project for order."
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "order_and_project.created",
    entityType: "project",
    entityId: project.id,
    metadata: {
      order_id: order.id,
      client_id: parsed.data.clientId,
      package_name: pkg.name,
      post_quota: pkg.post_quota,
      comment_quota: pkg.comment_quota,
      source: parsed.data.source,
    },
  });

  revalidatePath("/admin/packages");
  revalidatePath("/admin/projects");
  return ok({ orderId: order.id, projectId: project.id });
}

export async function updateOrderPaymentAction(input: {
  orderId: string;
  paymentStatus: string;
}): Promise<ActionResult<{ orderId: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updateOrderPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid payment status.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("orders")
    .update({ payment_status: parsed.data.paymentStatus })
    .eq("id", parsed.data.orderId);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "order.payment_status_updated",
    entityType: "order",
    entityId: parsed.data.orderId,
    metadata: { payment_status: parsed.data.paymentStatus },
  });

  revalidatePath("/admin/packages");
  return ok({ orderId: parsed.data.orderId });
}
