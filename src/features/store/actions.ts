"use server";

import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireRole } from "@/features/auth/session";
import { logAuditEvent } from "@/features/audit/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizePlainText } from "@/lib/sanitize";
import { err, ok, type ActionResult } from "@/lib/errors";
import {
  DEFAULT_TELEGRAM_URL,
  UNIT_COMMENT_PRICE_CENTS,
  UNIT_POST_PRICE_CENTS,
  calculateCustomOrderTotalCents,
  generateOrderCode,
} from "@/features/store/pricing";
import {
  completeOrderPasswordSchema,
  createPublicOrderSchema,
  updatePublicOrderStatusSchema,
  usernameSchema,
} from "@/features/store/schemas";
import {
  ORDER_EXPIRY_MINUTES,
  PENDING_ORDER_COOKIE,
  cleanupExpiredPublicOrders,
  isUsernameAvailable,
} from "@/features/store/provisioning";
import type { PackageRow, PublicOrderRow } from "@/types/database";

export interface CreatedPublicOrderSummary {
  orderCode: string;
  username: string;
  planName: string;
  postCount: number;
  commentCount: number;
  totalCents: number;
  cryptomusUrl: string | null;
  telegramUrl: string;
  expiresAt: string;
  paymentStatus: "pending" | "paid" | "cancelled";
  paidVia: "cryptomus" | "telegram" | null;
  setupToken: string | null;
}

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return hdrs.get("x-real-ip") || "unknown";
}

function buildTelegramDeepLink(orderCode: string): string {
  const base =
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_URL?.trim() || DEFAULT_TELEGRAM_URL;
  const cleanBase = base.replace(/\?.*$/, "").replace(/\/$/, "");
  return `${cleanBase}?start=${encodeURIComponent(orderCode)}`;
}

async function tryCreateCryptomusInvoice(params: {
  orderCode: string;
  totalCents: number;
}): Promise<string | null> {
  const merchantId = process.env.CRYPTOMUS_MERCHANT_ID;
  const apiKey = process.env.CRYPTOMUS_API_KEY;
  if (!merchantId || !apiKey) {
    return process.env.NEXT_PUBLIC_CRYPTOMUS_PAY_URL || null;
  }

  try {
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    ).replace(/\/$/, "");
    const isPublicHttps = appUrl.startsWith("https://");
    const payload: Record<string, unknown> = {
      amount: (params.totalCents / 100).toFixed(2),
      currency: "USD",
      order_id: params.orderCode,
      lifetime: ORDER_EXPIRY_MINUTES * 60,
      ...(isPublicHttps
        ? {
            url_return: `${appUrl}/order`,
            url_success: `${appUrl}/order`,
            url_callback: `${appUrl}/api/payments/cryptomus-webhook`,
          }
        : {}),
    };
    const body = JSON.stringify(payload);
    const sign = crypto
      .createHash("md5")
      .update(Buffer.from(body).toString("base64") + apiKey)
      .digest("hex");

    const res = await fetch("https://api.cryptomus.com/v1/payment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        merchant: merchantId,
        sign,
      },
      body,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Cryptomus invoice error:", res.status, errText);
      return process.env.NEXT_PUBLIC_CRYPTOMUS_PAY_URL || null;
    }
    const json = (await res.json()) as { result?: { url?: string } };
    return json.result?.url ?? process.env.NEXT_PUBLIC_CRYPTOMUS_PAY_URL ?? null;
  } catch (e) {
    console.error("Cryptomus fetch failed:", e);
    return process.env.NEXT_PUBLIC_CRYPTOMUS_PAY_URL || null;
  }
}

/** Real-time username availability check against profiles and active orders. */
export async function checkUsernameAction(
  username: string
): Promise<ActionResult<{ available: boolean; message: string }>> {
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success) {
    return ok({
      available: false,
      message: parsed.error.issues[0]?.message ?? "Invalid username",
    });
  }

  const check = await isUsernameAvailable(parsed.data);
  return ok({
    available: check.available,
    message: check.available
      ? "Username is available"
      : check.reason ?? "This username is not available.",
  });
}

/** Public rate-limited action to generate an Order ID, store it in cookie, and start 25-min timer. */
export async function createPublicOrderAction(
  input: Record<string, unknown>
): Promise<ActionResult<CreatedPublicOrderSummary>> {
  const ip = await getClientIp();
  const rate = await checkRateLimit(`public-order:${ip}`, 15, 15 * 60 * 1000);
  if (!rate.allowed) {
    return err(
      "RATE_LIMITED",
      "Too many order requests. Please wait a few minutes and try again."
    );
  }

  const parsed = createPublicOrderSchema.safeParse({
    packageId: input.packageId ?? "",
    postCount: input.postCount ?? 0,
    commentCount: input.commentCount ?? 0,
    username: input.username ?? "",
    customerEmail: input.customerEmail ?? "",
    telegramHandle: input.telegramHandle ?? "",
    website: input.website ?? "",
    preferredSubreddits: input.preferredSubreddits ?? "",
    notes: input.notes ?? "",
    paymentMethod: input.paymentMethod ?? "cryptomus",
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please check your order details."
    );
  }

  const availability = await isUsernameAvailable(parsed.data.username);
  if (!availability.available) {
    return err(
      "VALIDATION_ERROR",
      availability.reason ?? "This username is not available."
    );
  }

  const admin = createSupabaseAdminClient();
  let planName = "Custom Order";
  let packageId: string | null = null;
  let postCount = parsed.data.postCount;
  let commentCount = parsed.data.commentCount;
  let totalCents = calculateCustomOrderTotalCents({ postCount, commentCount });

  if (parsed.data.packageId) {
    const { data: pkg } = await admin
      .from("packages")
      .select("*")
      .eq("id", parsed.data.packageId)
      .eq("is_active", true)
      .single<PackageRow>();
    if (!pkg) {
      return err("NOT_FOUND", "Selected plan is no longer available.");
    }
    packageId = pkg.id;
    planName = pkg.name;
    postCount = pkg.post_quota;
    commentCount = pkg.comment_quota;
    totalCents = pkg.price_cents;
  }

  const orderCode = generateOrderCode();
  const expiresAt = new Date(
    Date.now() + ORDER_EXPIRY_MINUTES * 60 * 1000
  ).toISOString();
  const cryptomusUrl = await tryCreateCryptomusInvoice({
    orderCode,
    totalCents,
  });

  const contactSummary = [
    parsed.data.customerEmail ? sanitizePlainText(parsed.data.customerEmail) : "",
    parsed.data.telegramHandle ? sanitizePlainText(parsed.data.telegramHandle) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const { error: insertError } = await admin.from("public_orders").insert({
    order_code: orderCode,
    package_id: packageId,
    plan_name: planName,
    post_count: postCount,
    comment_count: commentCount,
    unit_post_price_cents: UNIT_POST_PRICE_CENTS,
    unit_comment_price_cents: UNIT_COMMENT_PRICE_CENTS,
    total_cents: totalCents,
    username: parsed.data.username,
    customer_email: parsed.data.customerEmail
      ? sanitizePlainText(parsed.data.customerEmail)
      : null,
    telegram_handle: parsed.data.telegramHandle
      ? sanitizePlainText(parsed.data.telegramHandle)
      : null,
    contact_handle: contactSummary || null,
    website: parsed.data.website ? sanitizePlainText(parsed.data.website) : null,
    preferred_subreddits: parsed.data.preferredSubreddits
      ? sanitizePlainText(parsed.data.preferredSubreddits)
      : null,
    notes: parsed.data.notes ? sanitizePlainText(parsed.data.notes) : null,
    payment_method: parsed.data.paymentMethod,
    payment_status: "pending",
    cryptomus_url: cryptomusUrl,
    expires_at: expiresAt,
  });

  if (insertError) {
    return err("INTERNAL_ERROR", insertError.message);
  }

  const cookieStore = await cookies();
  cookieStore.set(PENDING_ORDER_COOKIE, orderCode, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: ORDER_EXPIRY_MINUTES * 60,
  });

  return ok({
    orderCode,
    username: parsed.data.username,
    planName,
    postCount,
    commentCount,
    totalCents,
    cryptomusUrl,
    telegramUrl: buildTelegramDeepLink(orderCode),
    expiresAt,
    paymentStatus: "pending",
    paidVia: null,
    setupToken: null,
  });
}

/** Poll or refresh the active order status for the invoice screen. */
export async function getPublicOrderStatusAction(
  orderCode: string
): Promise<ActionResult<CreatedPublicOrderSummary & { expired: boolean }>> {
  await cleanupExpiredPublicOrders();
  const admin = createSupabaseAdminClient();
  const { data: order } = await admin
    .from("public_orders")
    .select("*")
    .eq("order_code", orderCode)
    .maybeSingle<PublicOrderRow>();

  if (!order) {
    const cookieStore = await cookies();
    cookieStore.delete(PENDING_ORDER_COOKIE);
    return err("NOT_FOUND", "Order expired or removed.");
  }

  const isExpired =
    order.payment_status === "pending" &&
    Boolean(order.expires_at) &&
    new Date(order.expires_at!).getTime() <= Date.now();

  if (isExpired) {
    await admin.from("public_orders").delete().eq("id", order.id);
    const cookieStore = await cookies();
    cookieStore.delete(PENDING_ORDER_COOKIE);
    return err("NOT_FOUND", "Order expired after 25 minutes.");
  }

  return ok({
    orderCode: order.order_code,
    username: order.username ?? order.order_code,
    planName: order.plan_name,
    postCount: order.post_count,
    commentCount: order.comment_count,
    totalCents: order.total_cents,
    cryptomusUrl: order.cryptomus_url,
    telegramUrl: buildTelegramDeepLink(order.order_code),
    expiresAt:
      order.expires_at ??
      new Date(Date.now() + ORDER_EXPIRY_MINUTES * 60 * 1000).toISOString(),
    paymentStatus: order.payment_status,
    paidVia: order.paid_via ?? null,
    setupToken: order.setup_token ?? null,
    expired: false,
  });
}

/** Expire/cancel an unpaid order and clear its cookie. */
export async function expirePendingOrderAction(
  orderCode?: string
): Promise<ActionResult<{ cleared: true }>> {
  const cookieStore = await cookies();
  const code = orderCode || cookieStore.get(PENDING_ORDER_COOKIE)?.value;
  if (code) {
    const admin = createSupabaseAdminClient();
    await admin
      .from("public_orders")
      .delete()
      .eq("order_code", code)
      .eq("payment_status", "pending");
  }
  cookieStore.delete(PENDING_ORDER_COOKIE);
  return ok({ cleared: true });
}

/** Clear cookie when Telegram payment finishes so user proceeds to /login. */
export async function clearPendingOrderCookieAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(PENDING_ORDER_COOKIE);
}

/**
 * Cryptomus post-payment step: user sets Password + Confirm Password,
 * clears must_change_password, logs in automatically, and enters /portal.
 */
export async function completeCryptomusPasswordAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = completeOrderPasswordSchema.safeParse({
    orderCode: input.orderCode ?? "",
    setupToken: input.setupToken ?? "",
    password: input.password ?? "",
    confirmPassword: input.confirmPassword ?? "",
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please check your password.",
      parsed.error.flatten().fieldErrors
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: order } = await admin
    .from("public_orders")
    .select("*")
    .eq("order_code", parsed.data.orderCode)
    .eq("setup_token", parsed.data.setupToken)
    .eq("payment_status", "paid")
    .maybeSingle<PublicOrderRow>();

  if (!order || !order.provisioned_client_id) {
    return err("FORBIDDEN", "Invalid or expired setup session.");
  }

  const { data: authUserData, error: getUserErr } =
    await admin.auth.admin.getUserById(order.provisioned_client_id);
  if (getUserErr || !authUserData.user?.email) {
    return err("INTERNAL_ERROR", "Account lookup failed.");
  }

  const { error: updateErr } = await admin.auth.admin.updateUserById(
    order.provisioned_client_id,
    { password: parsed.data.password }
  );
  if (updateErr) {
    return err("VALIDATION_ERROR", updateErr.message);
  }

  await admin
    .from("profiles")
    .update({ must_change_password: false })
    .eq("id", order.provisioned_client_id);

  await admin.from("client_credentials").upsert({
    client_id: order.provisioned_client_id,
    password_plain: parsed.data.password,
  });

  // Consume setup token so it cannot be reused
  await admin
    .from("public_orders")
    .update({ setup_token: null })
    .eq("id", order.id);

  const supabase = await createSupabaseServerClient();
  const { error: signInErr } = await supabase.auth.signInWithPassword({
    email: authUserData.user.email,
    password: parsed.data.password,
  });

  const cookieStore = await cookies();
  cookieStore.delete(PENDING_ORDER_COOKIE);

  if (signInErr) {
    redirect("/login");
  }

  redirect("/portal");
}

/** Admin action to mark a public order paid/cancelled from /admin/packages. */
export async function updatePublicOrderStatusAction(input: {
  id: string;
  paymentStatus: string;
}): Promise<ActionResult<{ id: string }>> {
  const { profile } = await requireRole("admin");
  const parsed = updatePublicOrderStatusSchema.safeParse(input);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid public order status.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("public_orders")
    .update({ payment_status: parsed.data.paymentStatus })
    .eq("id", parsed.data.id);

  if (error) {
    return err("INTERNAL_ERROR", error.message);
  }

  await logAuditEvent({
    actorId: profile.id,
    action: "public_order.status_updated",
    entityType: "public_order",
    entityId: parsed.data.id,
    metadata: { payment_status: parsed.data.paymentStatus },
  });

  revalidatePath("/admin/packages");
  return ok({ id: parsed.data.id });
}
