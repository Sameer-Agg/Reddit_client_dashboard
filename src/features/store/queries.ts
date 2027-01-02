import { cookies } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  ORDER_EXPIRY_MINUTES,
  PENDING_ORDER_COOKIE,
  cleanupExpiredPublicOrders,
} from "@/features/store/provisioning";
import { DEFAULT_TELEGRAM_URL } from "@/features/store/pricing";
import type { CreatedPublicOrderSummary } from "@/features/store/actions";
import type {
  ContributorStatus,
  PackageRow,
  PublicOrderRow,
} from "@/types/database";

export interface AnonymousAccountShowcaseItem {
  label: string; // e.g., "Acc-1"
  status: ContributorStatus;
  accountAgeYears: number | null;
  karma: number | null;
}

/**
 * Public-safe list of active/in-use/paused Reddit accounts, sorted highest karma first.
 * NEVER selects or returns reddit_username, name, contact, or internal notes.
 */
export async function listPublicAccountsShowcase(): Promise<
  AnonymousAccountShowcaseItem[]
> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("contributors")
    .select("status, account_age_years, karma, created_at")
    .neq("status", "suspended")
    .not("karma", "is", null)
    .not("account_age_years", "is", null)
    .order("karma", { ascending: false, nullsFirst: false })
    .order("account_age_years", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: true });

  if (!error && data) {
    return data.map((row, index) => ({
      label: `Acc-${index + 1}`,
      status: row.status as ContributorStatus,
      accountAgeYears:
        row.account_age_years === null || row.account_age_years === undefined
          ? null
          : Number(row.account_age_years),
      karma:
        row.karma === null || row.karma === undefined
          ? null
          : Number(row.karma),
    }));
  }

  // Fallback if migration 007 columns are not yet applied in Supabase
  const { data: fallbackData } = await admin
    .from("contributors")
    .select("status, created_at")
    .neq("status", "suspended")
    .order("created_at", { ascending: true });

  return (fallbackData ?? []).map((row, index) => ({
    label: `Acc-${index + 1}`,
    status: row.status as ContributorStatus,
    accountAgeYears: null,
    karma: null,
  }));
}

/** Public-safe list of active plans shown on /order. */
export async function listPublicPackages(): Promise<PackageRow[]> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("packages")
    .select(
      "id, name, post_quota, comment_quota, price_cents, is_active, created_at, updated_at"
    )
    .eq("is_active", true)
    .order("price_cents", { ascending: true });

  return (data ?? []) as PackageRow[];
}

/** Admin-only list of public store orders created on /order. */
export async function listPublicOrders(): Promise<{
  items: PublicOrderRow[];
  error?: string;
}> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("public_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return {
    items: (data ?? []) as PublicOrderRow[],
    error: error?.message,
  };
}

/** Restore the user's active invoice from the HTTP cookie if it hasn't expired. */
export async function getPendingOrderFromCookie(): Promise<CreatedPublicOrderSummary | null> {
  const cookieStore = await cookies();
  const orderCode = cookieStore.get(PENDING_ORDER_COOKIE)?.value;
  if (!orderCode) return null;

  await cleanupExpiredPublicOrders();
  const admin = createSupabaseAdminClient();
  const { data: order } = await admin
    .from("public_orders")
    .select("*")
    .eq("order_code", orderCode)
    .maybeSingle<PublicOrderRow>();

  if (!order) return null;

  if (
    order.payment_status === "pending" &&
    order.expires_at &&
    new Date(order.expires_at).getTime() <= Date.now()
  ) {
    await admin.from("public_orders").delete().eq("id", order.id);
    return null;
  }

  const tgBase = (
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_URL?.trim() || DEFAULT_TELEGRAM_URL
  )
    .replace(/\?.*$/, "")
    .replace(/\/$/, "");

  return {
    orderCode: order.order_code,
    username: order.username ?? order.order_code,
    planName: order.plan_name,
    postCount: order.post_count,
    commentCount: order.comment_count,
    totalCents: order.total_cents,
    cryptomusUrl: order.cryptomus_url,
    telegramUrl: `${tgBase}?start=${encodeURIComponent(order.order_code)}`,
    expiresAt:
      order.expires_at ??
      new Date(Date.now() + ORDER_EXPIRY_MINUTES * 60 * 1000).toISOString(),
    paymentStatus: order.payment_status,
    paidVia: order.paid_via ?? null,
    setupToken: order.setup_token ?? null,
  };
}
