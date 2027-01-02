import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PublicOrderRow } from "@/types/database";

export const ORDER_EXPIRY_MINUTES = 25;
export const PENDING_ORDER_COOKIE = "ro_pending_order";

/** Generate a random strong temporary password without ambiguous characters. */
export function generateTempPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/** Delete any unpaid public orders whose 25-minute window has expired. */
export async function cleanupExpiredPublicOrders(): Promise<void> {
  const admin = createSupabaseAdminClient();
  const nowIso = new Date().toISOString();
  await admin
    .from("public_orders")
    .delete()
    .eq("payment_status", "pending")
    .lte("expires_at", nowIso);
}

/**
 * Check real-time username availability across existing client profiles
 * and active (unexpired) pending orders.
 */
export async function isUsernameAvailable(username: string): Promise<{
  available: boolean;
  reason?: string;
}> {
  const normalized = username.trim().toLowerCase();
  if (normalized.length < 3) {
    return { available: false, reason: "Username must be at least 3 characters." };
  }

  await cleanupExpiredPublicOrders();
  const admin = createSupabaseAdminClient();

  const { data: existingProfile, error: profErr } = await admin
    .from("profiles")
    .select("id")
    .ilike("username", normalized)
    .limit(1);

  if (!profErr && existingProfile && existingProfile.length > 0) {
    return { available: false, reason: "This username is not available." };
  }

  // Also check profiles.name if migration 008 hasn't been applied yet
  if (profErr) {
    const { data: nameMatch } = await admin
      .from("profiles")
      .select("id")
      .ilike("name", normalized)
      .limit(1);
    if (nameMatch && nameMatch.length > 0) {
      return { available: false, reason: "This username is not available." };
    }
  }

  const nowIso = new Date().toISOString();
  const { data: pendingOrder, error: ordErr } = await admin
    .from("public_orders")
    .select("id")
    .ilike("username", normalized)
    .eq("payment_status", "pending")
    .gt("expires_at", nowIso)
    .limit(1);

  if (!ordErr && pendingOrder && pendingOrder.length > 0) {
    return {
      available: false,
      reason: "This username is currently reserved by an active order.",
    };
  }

  return { available: true };
}

export interface FulfilledOrderResult {
  orderCode: string;
  username: string;
  loginEmail: string;
  tempPassword: string;
  setupToken: string;
  paidVia: "cryptomus" | "telegram";
}

/**
 * Idempotently provision the client account, order, and project once payment succeeds.
 */
export async function fulfillPaidPublicOrder(params: {
  orderCode: string;
  paidVia: "cryptomus" | "telegram";
}): Promise<FulfilledOrderResult> {
  const admin = createSupabaseAdminClient();
  const { data: order, error: ordErr } = await admin
    .from("public_orders")
    .select("*")
    .eq("order_code", params.orderCode)
    .single<PublicOrderRow>();

  if (ordErr || !order) {
    throw new Error("Order not found or expired.");
  }

  const username = (order.username || order.order_code).trim();
  const authEmail =
    order.customer_email && order.customer_email.includes("@")
      ? order.customer_email.trim().toLowerCase()
      : `${username.toLowerCase()}@clients.redditops.local`;

  // Idempotent return if already provisioned
  if (
    order.payment_status === "paid" &&
    order.provisioned_client_id &&
    order.setup_token
  ) {
    const { data: creds } = await admin
      .from("client_credentials")
      .select("password_plain")
      .eq("client_id", order.provisioned_client_id)
      .maybeSingle<{ password_plain: string }>();

    return {
      orderCode: order.order_code,
      username,
      loginEmail: authEmail,
      tempPassword: creds?.password_plain ?? "",
      setupToken: order.setup_token,
      paidVia: order.paid_via ?? params.paidVia,
    };
  }

  if (
    order.payment_status === "pending" &&
    order.expires_at &&
    new Date(order.expires_at).getTime() <= Date.now()
  ) {
    throw new Error("This order expired after 25 minutes. Please create a new order.");
  }

  const tempPassword = generateTempPassword(12);
  const setupToken = crypto.randomBytes(24).toString("hex");

  const { data: createdAuth, error: authErr } =
    await admin.auth.admin.createUser({
      email: authEmail,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        name: username,
        username,
        role: "client",
      },
    });

  let clientId = createdAuth.user?.id ?? "";
  if (authErr || !clientId) {
    // Recover cleanly if a previous attempt created auth.users before failing
    const { data: listData } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const existingUser = listData?.users?.find(
      (u) => u.email?.toLowerCase() === authEmail
    );
    if (!existingUser) {
      throw new Error(authErr?.message ?? "Failed to create client account.");
    }
    clientId = existingUser.id;
    await admin.auth.admin.updateUserById(clientId, {
      password: tempPassword,
    });
  }

  const { error: profUpsertErr } = await admin.from("profiles").upsert(
    {
      id: clientId,
      name: username,
      username,
      role: "client",
      telegram_handle: order.telegram_handle || null,
      is_active: true,
      must_change_password: true,
    },
    { onConflict: "id" }
  );

  if (profUpsertErr) {
    throw new Error(profUpsertErr.message);
  }

  await admin.from("client_credentials").upsert({
    client_id: clientId,
    password_plain: tempPassword,
  });

  // Ensure package_id is valid or null (custom orders have package_id = null)
  const { data: agencyOrder, error: agencyOrdErr } = await admin
    .from("orders")
    .insert({
      client_id: clientId,
      package_id: order.package_id ?? null,
      package_name: order.plan_name,
      post_quota: order.post_count,
      comment_quota: order.comment_count,
      source: params.paidVia === "telegram" ? "telegram" : "other",
      payment_status: "paid",
    })
    .select("id")
    .single<{ id: string }>();

  if (agencyOrdErr || !agencyOrder) {
    throw new Error(agencyOrdErr?.message ?? "Failed to create campaign order.");
  }

  const subreddits = (order.preferred_subreddits || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { data: project, error: projErr } = await admin
    .from("projects")
    .insert({
      client_id: clientId,
      order_id: agencyOrder.id,
      brand_name: username,
      goals: order.website ? `Website: ${order.website}` : null,
      target_subreddits: subreddits,
      dos_and_donts: order.notes || null,
      status: "active",
    })
    .select("id")
    .single<{ id: string }>();

  if (projErr || !project) {
    throw new Error(projErr?.message ?? "Failed to create campaign project.");
  }

  await admin
    .from("public_orders")
    .update({
      payment_status: "paid",
      paid_via: params.paidVia,
      provisioned_client_id: clientId,
      provisioned_project_id: project.id,
      setup_token: setupToken,
    })
    .eq("id", order.id);

  await admin.from("audit_logs").insert({
    actor_id: null,
    action: "public_order.paid_provisioned",
    entity_type: "public_order",
    entity_id: order.id,
    metadata: {
      order_code: order.order_code,
      username,
      paid_via: params.paidVia,
      project_id: project.id,
    },
  });

  return {
    orderCode: order.order_code,
    username,
    loginEmail: authEmail,
    tempPassword,
    setupToken,
    paidVia: params.paidVia,
  };
}
