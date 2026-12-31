import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildIlikeOrFilter } from "@/lib/query";
import type { ProfileRow } from "@/types/database";

export interface ClientListItem extends ProfileRow {
  email: string;
}

export interface PaginatedClients {
  items: ClientListItem[];
  total: number;
  page: number;
  pageSize: number;
  error?: string;
}

/** Fetch paginated client profiles merged with their auth email (admin-only). */
export async function listClients(params: {
  page?: number;
  pageSize?: number;
  search?: string;
}): Promise<PaginatedClients> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 15));
  const search = (params.search ?? "").trim();

  const admin = createSupabaseAdminClient();

  let query = admin
    .from("profiles")
    .select("*", { count: "exact" })
    .eq("role", "client")
    .order("created_at", { ascending: false });

  const filter = buildIlikeOrFilter(
    ["name", "company", "telegram_handle"],
    search
  );
  if (filter) {
    query = query.or(filter);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data: profiles, count, error } = await query.range(from, to);

  if (error) {
    return {
      items: [],
      total: 0,
      page,
      pageSize,
      error: "Failed to load clients. Confirm database migrations are applied.",
    };
  }

  // Merge auth emails for displayed profiles
  const emailMap = new Map<string, string>();
  const { data: authList } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  for (const user of authList?.users ?? []) {
    if (user.email) {
      emailMap.set(user.id, user.email);
    }
  }

  const items: ClientListItem[] = (profiles ?? []).map((p) => ({
    ...(p as ProfileRow),
    email: emailMap.get(p.id) ?? "—",
  }));

  return {
    items,
    total: count ?? items.length,
    page,
    pageSize,
  };
}
