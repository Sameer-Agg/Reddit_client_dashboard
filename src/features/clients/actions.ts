"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { err, ok, type ActionResult } from "@/lib/errors";
import {
  createClientSchema,
  resetClientPasswordSchema,
  toggleClientStatusSchema,
} from "@/features/clients/schemas";

/** Create a new client account with a temporary password (forced change on first login). */
export async function createClientAction(
  _prevState: ActionResult<{ clientId: string; email: string }> | null,
  formData: FormData
): Promise<ActionResult<{ clientId: string; email: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createClientSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company"),
    telegramHandle: formData.get("telegramHandle"),
    temporaryPassword: formData.get("temporaryPassword"),
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      "Please fix the highlighted fields.",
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

  await logAuditEvent({
    actorId: adminId,
    action: "client.created",
    entityType: "profile",
    entityId: clientId,
    metadata: {
      email: emailLower,
      name: parsed.data.name,
      company: parsed.data.company || null,
    },
  });

  revalidatePath("/admin/clients");
  return ok({ clientId, email: emailLower });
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

  await logAuditEvent({
    actorId: adminId,
    action: "client.password_reset",
    entityType: "profile",
    entityId: parsed.data.clientId,
  });

  revalidatePath("/admin/clients");
  return ok({ clientId: parsed.data.clientId });
}
