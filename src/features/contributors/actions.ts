"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/features/audit/logger";
import { err, ok, type ActionResult } from "@/lib/errors";
import {
  createBrandAccountSchema,
  createContributorSchema,
  updateBrandAccountStatusSchema,
  updateContributorStatusSchema,
} from "@/features/contributors/schemas";
import { parseContributorsCsv } from "@/features/contributors/csv";

export async function createContributorAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const rawAge = formData.get("accountAgeYears");
  const rawKarma = formData.get("karma");

  const parsed = createContributorSchema.safeParse({
    name: formData.get("name") ?? "",
    contact: formData.get("contact") ?? "",
    redditUsername: formData.get("redditUsername") ?? "",
    status: formData.get("status") || "active",
    accountAgeYears: rawAge && String(rawAge).trim() !== "" ? rawAge : null,
    karma: rawKarma && String(rawKarma).trim() !== "" ? rawKarma : null,
    niche: formData.get("niche") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid contributor details.",
      parsed.error.flatten().fieldErrors
    );
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("contributors")
    .insert({
      name: parsed.data.name,
      contact: parsed.data.contact || null,
      reddit_username: parsed.data.redditUsername,
      status: parsed.data.status,
      account_age_years: parsed.data.accountAgeYears ?? null,
      karma: parsed.data.karma ?? null,
      niche: parsed.data.niche || null,
      notes: parsed.data.notes || null,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return err(
      "CONFLICT",
      error?.code === "23505"
        ? "A contributor with that Reddit username already exists."
        : error?.message || "Failed to create contributor."
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "contributor.created",
    entityType: "contributor",
    entityId: data.id,
    metadata: { reddit_username: parsed.data.redditUsername },
  });

  revalidatePath("/admin/contributors");
  return ok({ id: data.id });
}

export async function updateContributorStatusAction(input: {
  id: string;
  status: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updateContributorStatusSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid contributor status.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("contributors")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "contributor.status_updated",
    entityType: "contributor",
    entityId: parsed.data.id,
    metadata: { status: parsed.data.status },
  });

  revalidatePath("/admin/contributors");
  return ok({ id: parsed.data.id });
}

export async function importContributorsCsvAction(
  csvText: string
): Promise<
  ActionResult<{ importedCount: number; errors: { row: number; message: string }[] }>
> {
  const { userId: adminId } = await requireRole("admin");

  if (!csvText.trim()) {
    return err("VALIDATION_ERROR", "CSV content cannot be empty.");
  }

  const { validRows, errors } = parseContributorsCsv(csvText);
  if (validRows.length === 0) {
    return err(
      "VALIDATION_ERROR",
      errors[0]?.message ?? "No valid rows found in CSV."
    );
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("contributors")
    .upsert(validRows, { onConflict: "reddit_username" });

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "contributor.csv_imported",
    entityType: "contributor",
    metadata: { imported_count: validRows.length, error_count: errors.length },
  });

  revalidatePath("/admin/contributors");
  return ok({ importedCount: validRows.length, errors });
}

export async function createBrandAccountAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");

  const parsed = createBrandAccountSchema.safeParse({
    clientId: formData.get("clientId"),
    redditUsername: formData.get("redditUsername"),
    status: formData.get("status") || "active",
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid brand account.",
      parsed.error.flatten().fieldErrors
    );
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("brand_accounts")
    .insert({
      client_id: parsed.data.clientId,
      reddit_username: parsed.data.redditUsername,
      status: parsed.data.status,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return err(
      "CONFLICT",
      error?.code === "23505"
        ? "That brand account already exists for this client."
        : error?.message || "Failed to add brand account."
    );
  }

  await logAuditEvent({
    actorId: adminId,
    action: "brand_account.created",
    entityType: "brand_account",
    entityId: data.id,
    metadata: {
      client_id: parsed.data.clientId,
      reddit_username: parsed.data.redditUsername,
    },
  });

  revalidatePath("/admin/contributors");
  return ok({ id: data.id });
}

export async function updateBrandAccountStatusAction(input: {
  id: string;
  status: string;
}): Promise<ActionResult<{ id: string }>> {
  const { userId: adminId } = await requireRole("admin");
  const parsed = updateBrandAccountStatusSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid brand account status.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("brand_accounts")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: adminId,
    action: "brand_account.status_updated",
    entityType: "brand_account",
    entityId: parsed.data.id,
    metadata: { status: parsed.data.status },
  });

  revalidatePath("/admin/contributors");
  return ok({ id: parsed.data.id });
}
