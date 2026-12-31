import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AuditLogRow } from "@/types/database";

export interface AdminDashboardCounts {
  activeProjectsCount: number;
  itemsDueCount: number;
  awaitingReviewCount: number;
  unreadMessagesCount: number;
}

export interface AuditLogItem extends AuditLogRow {
  actor_name: string;
}

export async function getAdminDashboardData() {
  const admin = createSupabaseAdminClient();
  const todayIso = new Date().toISOString().slice(0, 10);

  const [
    activeProjectsRes,
    itemsDueRes,
    awaitingReviewRes,
    unreadMessagesRes,
    dueDeliverablesRes,
  ] = await Promise.all([
    admin
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    admin
      .from("deliverables")
      .select("id", { count: "exact", head: true })
      .lte("due_date", todayIso)
      .not("status", "in", "(published,removed,cancelled)"),
    admin
      .from("deliverables")
      .select("id", { count: "exact", head: true })
      .eq("status", "client_review"),
    admin
      .from("messages")
      .select("id, profiles!messages_sender_id_fkey!inner(role)", {
        count: "exact",
        head: true,
      })
      .is("read_at", null)
      .eq("profiles.role", "client"),
    admin
      .from("deliverables")
      .select("id, project_id, type, subreddit, status, due_date, projects!inner(brand_name)")
      .not("status", "in", "(published,removed,cancelled)")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(8),
  ]);

  const counts: AdminDashboardCounts = {
    activeProjectsCount: activeProjectsRes.count ?? 0,
    itemsDueCount: itemsDueRes.count ?? 0,
    awaitingReviewCount: awaitingReviewRes.count ?? 0,
    unreadMessagesCount: unreadMessagesRes.count ?? 0,
  };

  const upcomingDeliverables = (dueDeliverablesRes.data ?? []).map((row) => {
    const proj = row.projects as { brand_name?: string } | null;
    return {
      id: row.id as string,
      project_id: row.project_id as string,
      brand_name: proj?.brand_name ?? "Project",
      type: row.type as string,
      subreddit: row.subreddit as string,
      status: row.status as string,
      due_date: row.due_date as string | null,
    };
  });

  return { counts, upcomingDeliverables };
}

export async function listAuditLogs(params: {
  page?: number;
  pageSize?: number;
  entityType?: string;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 25));
  const entityType = (params.entityType ?? "all").trim();

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("audit_logs")
    .select("*, profiles!audit_logs_actor_id_fkey(name)", { count: "exact" })
    .order("created_at", { ascending: false });

  if (entityType !== "all") {
    query = query.eq("entity_type", entityType);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  const items: AuditLogItem[] = (data ?? []).map((row) => {
    const actor = row.profiles as { name?: string } | null;
    return {
      id: row.id as string,
      actor_id: row.actor_id as string | null,
      action: row.action as string,
      entity_type: row.entity_type as string,
      entity_id: row.entity_id as string | null,
      metadata: (row.metadata as Record<string, unknown>) ?? {},
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      actor_name: actor?.name ?? "System",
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
