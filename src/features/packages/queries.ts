import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  OrderRow,
  PackageRow,
  ProjectRow,
  ProjectStatus,
} from "@/types/database";

export interface OrderWithProject extends OrderRow {
  client_name: string;
  client_company: string | null;
  project_id: string | null;
  brand_name: string | null;
  project_status: ProjectStatus | null;
}

export interface AdminProjectListItem extends ProjectRow {
  client_name: string;
  client_company: string | null;
  package_name: string;
  post_quota: number;
  comment_quota: number;
}

export async function listPackages(): Promise<{
  items: PackageRow[];
  error?: string;
}> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("packages")
    .select("*")
    .order("price_cents", { ascending: true });

  return {
    items: (data ?? []) as PackageRow[],
    error: error?.message,
  };
}

export async function listOrdersWithProjects(params: {
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 15));

  const admin = createSupabaseAdminClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await admin
    .from("orders")
    .select(
      "*, profiles!orders_client_id_fkey(name, company), projects(id, brand_name, status)",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  const items: OrderWithProject[] = (data ?? []).map((row) => {
    const profile = row.profiles as { name?: string; company?: string | null } | null;
    const projectRaw = row.projects as
      | { id: string; brand_name: string; status: ProjectStatus }
      | { id: string; brand_name: string; status: ProjectStatus }[]
      | null;
    const project = Array.isArray(projectRaw) ? projectRaw[0] : projectRaw;

    return {
      id: row.id as string,
      client_id: row.client_id as string,
      package_id: row.package_id as string,
      package_name: row.package_name as string,
      post_quota: row.post_quota as number,
      comment_quota: row.comment_quota as number,
      source: row.source as OrderRow["source"],
      payment_status: row.payment_status as OrderRow["payment_status"],
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      client_name: profile?.name ?? "Unknown",
      client_company: profile?.company ?? null,
      project_id: project?.id ?? null,
      brand_name: project?.brand_name ?? null,
      project_status: project?.status ?? null,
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

export async function listAdminProjects(params: {
  page?: number;
  pageSize?: number;
  status?: ProjectStatus | "all";
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 15));
  const status = params.status ?? "all";

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("projects")
    .select(
      "*, profiles!projects_client_id_fkey(name, company), orders!projects_order_id_fkey(package_name, post_quota, comment_quota)",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (status !== "all") {
    query = query.eq("status", status);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  const items: AdminProjectListItem[] = (data ?? []).map((row) => {
    const profile = row.profiles as { name?: string; company?: string | null } | null;
    const order = row.orders as {
      package_name?: string;
      post_quota?: number;
      comment_quota?: number;
    } | null;

    return {
      id: row.id as string,
      client_id: row.client_id as string,
      order_id: row.order_id as string,
      brand_name: row.brand_name as string,
      goals: row.goals as string | null,
      target_subreddits: (row.target_subreddits as string[]) ?? [],
      keywords: (row.keywords as string[]) ?? [],
      dos_and_donts: row.dos_and_donts as string | null,
      status: row.status as ProjectStatus,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      client_name: profile?.name ?? "Unknown",
      client_company: profile?.company ?? null,
      package_name: order?.package_name ?? "Custom",
      post_quota: order?.post_quota ?? 0,
      comment_quota: order?.comment_quota ?? 0,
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
