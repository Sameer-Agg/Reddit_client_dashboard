import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { NotificationRow } from "@/types/database";

export async function listUserNotifications(
  userId: string,
  params?: { page?: number; pageSize?: number }
) {
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params?.pageSize ?? 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createSupabaseAdminClient();
  const [{ data, count, error }, { count: unreadCount }] = await Promise.all([
    admin
      .from("notifications")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(from, to),
    admin
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null),
  ]);

  return {
    items: (data ?? []) as NotificationRow[],
    total: count ?? 0,
    unreadCount: unreadCount ?? 0,
    page,
    pageSize,
    error: error?.message,
  };
}
