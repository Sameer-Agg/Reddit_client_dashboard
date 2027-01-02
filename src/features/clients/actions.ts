"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { err, ok, type ActionResult } from "@/lib/errors";
import { generateResetTokenPair } from "@/features/auth/reset-tokens";
import {
  createClientSchema,
  resetClientPasswordSchema,
  toggleClientStatusSchema,
} from "@/features/clients/schemas";

import type { PackageRow } from "@/types/database";

/** Create a new client account (and optionally initialize their project, plan/custom quotas, and assigned accounts in one step). */
export async function createClientAction(
  _prevState: ActionResult<{
    clientId: string;
    email: string;
    temporaryPassword: string;
    projectId?: string;
  }> | null,
  formData: FormData
): Promise<
  ActionResult<{
    clientId: string;
    email: string;
    temporaryPassword: string;
    projectId?: string;
  }>
> {
  const { userId: adminId } = await requireRole("admin");

  const rawContributorIds = formData
    .getAll("contributorIds")
    .filter((v): v is string => typeof v === "string" && v.length > 0);

  const parsed = createClientSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    company: formData.get("company") ?? "",
    telegramHandle: formData.get("telegramHandle") ?? "",
    temporaryPassword: formData.get("temporaryPassword") ?? "",
    packageId: formData.get("packageId") ?? "",
    customPosts: formData.get("customPosts") || 0,
    customComments: formData.get("customComments") || 0,
    brandName: formData.get("brandName") ?? "",
    contributorIds: rawContributorIds,
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const admin = createSupabaseAdminClient();
  const emailLower = parsed.data.email.toLowerCase();

  const { data: createdAuth, error: authError } =
    await admin.auth.admin.createUser({
      email: emailLower,
      password: parsed.data.temporaryPassword,
      email_confirm: true,
    });

  if (authError || !createdAuth.user) {
    return err(
      "CONFLICT",
      authError?.message || "Could not create client user in Supabase Auth."
    );
  }

  const clientId = createdAuth.user.id;

  const { error: profileError } = await admin.from("profiles").insert({
    id: clientId,
    name: parsed.data.name,
    role: "client",
    company: parsed.data.company || null,
    telegram_handle: parsed.data.telegramHandle || null,
    is_active: true,
    must_change_password: true,
  });

  if (profileError) {
    // Roll back auth user if profile insert fails
    await admin.auth.admin.deleteUser(clientId);
    return err("INTERNAL_ERROR", "Failed to create client profile.");
  }

  await admin.from("client_credentials").upsert({
    client_id: clientId,
    password_plain: parsed.data.temporaryPassword,
  });

  let createdProjectId: string | undefined;

  // Resolve quotas from either a selected plan or custom post/comment counts
  let orderPayload: {
    package_id: string | null;
    package_name: string;
    post_quota: number;
    comment_quota: number;
  } | null = null;

  if (parsed.data.packageId) {
    const { data: pkg } = await admin
      .from("packages")
      .select("*")
      .eq("id", parsed.data.packageId)
      .single<PackageRow>();
    if (pkg) {
      orderPayload = {
        package_id: pkg.id,
        package_name: pkg.name,
        post_quota: pkg.post_quota,
        comment_quota: pkg.comment_quota,
      };
    }
  } else if (
    parsed.data.customPosts > 0 ||
    parsed.data.customComments > 0 ||
    parsed.data.contributorIds.length > 0
  ) {
    orderPayload = {
      package_id: null,
      package_name: "Custom",
      post_quota: parsed.data.customPosts,
      comment_quota: parsed.data.customComments,
    };
  }

  if (orderPayload) {
    const { data: order } = await admin
      .from("orders")
      .insert({
        client_id: clientId,
        package_id: orderPayload.package_id,
        package_name: orderPayload.package_name,
        post_quota: orderPayload.post_quota,
        comment_quota: orderPayload.comment_quota,
        source: "telegram",
        payment_status: "paid",
      })
      .select("id")
      .single<{ id: string }>();

    if (order) {
      const { data: project } = await admin
        .from("projects")
        .insert({
          client_id: clientId,
          order_id: order.id,
          brand_name:
            parsed.data.brandName ||
            parsed.data.company ||
            parsed.data.name,
          status: "active",
        })
        .select("id")
        .single<{ id: string }>();

      if (project) {
        createdProjectId = project.id;
        if (parsed.data.contributorIds.length > 0) {
          await admin.from("assignments").insert(
            parsed.data.contributorIds.map((contributorId) => ({
              project_id: project.id,
              contributor_id: contributorId,
            }))
          );
        }
      }
    }
  }

  await logAuditEvent({
    actorId: adminId,
    action: "client.created",
    entityType: "profile",
    entityId: clientId,
    metadata: {
      email: emailLower,
      name: parsed.data.name,
      company: parsed.data.company || null,
      project_id: createdProjectId ?? null,
      assigned_accounts: parsed.data.contributorIds.length,
    },
  });

  revalidatePath("/admin/clients");
  revalidatePath("/admin/projects");
  revalidatePath("/admin/packages");
  return ok({
    clientId,
    email: emailLower,
    temporaryPassword: parsed.data.temporaryPassword,
    projectId: createdProjectId,
  });
}

/** Enable or disable a client account. */
export async function toggleClientActiveAction(input: {
  clientId: string;
  isActive: boolean;
}): Promise<ActionResult<{ clientId: string; isActive: boolean }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = toggleClientStatusSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid request.");
  }

  const admin = createSupabaseAdminClient();

  const { error: updateError } = await admin
    .from("profiles")
    .update({ is_active: parsed.data.isActive })
    .eq("id", parsed.data.clientId)
    .eq("role", "client");

  if (updateError) {
    return err("INTERNAL_ERROR", "Failed to update client status.");
  }

  await admin.auth.admin.updateUserById(parsed.data.clientId, {
    ban_duration: parsed.data.isActive ? "none" : "876000h",
  });

  await logAuditEvent({
    actorId: adminId,
    action: parsed.data.isActive ? "client.enabled" : "client.disabled",
    entityType: "profile",
    entityId: parsed.data.clientId,
  });

  revalidatePath("/admin/clients");
  return ok({ clientId: parsed.data.clientId, isActive: parsed.data.isActive });
}

/** Reset a client's password to a new temporary password and require change on next login. */
export async function resetClientPasswordAction(input: {
  clientId: string;
  temporaryPassword: string;
}): Promise<ActionResult<{ clientId: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = resetClientPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid password."
    );
  }

  const admin = createSupabaseAdminClient();

  const { error: authError } = await admin.auth.admin.updateUserById(
    parsed.data.clientId,
    { password: parsed.data.temporaryPassword }
  );

  if (authError) {
    return err("INTERNAL_ERROR", authError.message);
  }

  await admin
    .from("profiles")
    .update({ must_change_password: true })
    .eq("id", parsed.data.clientId)
    .eq("role", "client");

  await admin.from("client_credentials").upsert({
    client_id: parsed.data.clientId,
    password_plain: parsed.data.temporaryPassword,
  });

  await logAuditEvent({
    actorId: adminId,
    action: "client.password_reset",
    entityType: "profile",
    entityId: parsed.data.clientId,
  });

  revalidatePath("/admin/clients");
  return ok({ clientId: parsed.data.clientId });
}

/** Generate a single-use, 24-hour password reset link for a client (e.g. to send via Telegram). */
export async function createClientResetLinkAction(
  clientId: string
): Promise<ActionResult<{ url: string; expiresAt: string }>> {
  const { userId: adminId } = await requireRole("admin");

  if (!clientId) {
    return err("VALIDATION_ERROR", "Invalid client ID.");
  }

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", clientId)
    .eq("role", "client")
    .maybeSingle<{ id: string }>();

  if (!profile) {
    return err("NOT_FOUND", "Client account not found.");
  }

  const { rawToken, tokenHash, expiresAt } = generateResetTokenPair();

  // Expire any previous unused links for this client
  await admin
    .from("password_reset_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("user_id", clientId)
    .is("used_at", null);

  const { error } = await admin.from("password_reset_tokens").insert({
    user_id: clientId,
    token_hash: tokenHash,
    expires_at: expiresAt,
    created_by: adminId,
  });

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  await logAuditEvent({
    actorId: adminId,
    action: "client.reset_link_created",
    entityType: "profile",
    entityId: clientId,
  });

  return ok({
    url: `${baseUrl}/reset-password/${rawToken}`,
    expiresAt,
  });
}
