import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildIlikeOrFilter, sanitizeSearchTerm } from "@/lib/query";
import type {
  BrandAccountRow,
  ContributorRow,
  ContributorStatus,
} from "@/types/database";

export interface BrandAccountWithClient extends BrandAccountRow {
  client_name: string;
  client_company: string | null;
}

export async function listContributors(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: ContributorStatus | "all";
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 15));
  const search = (params.search ?? "").trim();
  const status = params.status ?? "all";

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("contributors")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (status !== "all") {
    query = query.eq("status", status);
  }
  const filter = buildIlikeOrFilter(
    ["name", "reddit_username", "contact"],
    search
  );
  if (filter) {
    query = query.or(filter);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  return {
    items: (data ?? []) as ContributorRow[],
    total: count ?? 0,
    page,
    pageSize,
    error: error?.message,
  };
}

export async function listBrandAccounts(params: {
  page?: number;
  pageSize?: number;
  search?: string;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 15));
  const search = (params.search ?? "").trim();

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("brand_accounts")
    .select("*, profiles!brand_accounts_client_id_fkey(name, company)", {
      count: "exact",
    })
    .order("created_at", { ascending: false });

  const term = sanitizeSearchTerm(search);
  if (term.length > 0) {
    query = query.ilike("reddit_username", `%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  const items: BrandAccountWithClient[] = (data ?? []).map((row) => {
    const profile = row.profiles as { name?: string; company?: string | null } | null;
    return {
      id: row.id as string,
      client_id: row.client_id as string,
      reddit_username: row.reddit_username as string,
      status: row.status as BrandAccountRow["status"],
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      client_name: profile?.name ?? "Unknown client",
      client_company: profile?.company ?? null,
    };
  });

  return {
    items,
    total: count ?? 0,
    page,
    pageSize,
    error: error?.message,
  };
}

export async function listClientOptions() {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, name, company")
    .eq("role", "client")
    .eq("is_active", true)
    .order("name", { ascending: true });

  return (data ?? []) as { id: string; name: string; company: string | null }[];
}
