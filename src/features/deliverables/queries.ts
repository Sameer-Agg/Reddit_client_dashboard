import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  computeProjectProgress,
  type ProjectProgress,
} from "@/features/deliverables/progress";
import type {
  DeliverableEventRow,
  DeliverableRow,
  DeliverableStatus,
  DeliverableType,
  ProjectQuotaSummary,
} from "@/types/database";

export interface DeliverableWithPublisher extends DeliverableRow {
  publisher_label: string;
  events: DeliverableEventRow[];
}

export interface ClientDeliverableItem extends DeliverableRow {
  project_brand_name: string;
  publisher_label: string;
  events: DeliverableEventRow[];
}

export async function listProjectDeliverables(
  projectId: string
): Promise<DeliverableWithPublisher[]> {
  const admin = createSupabaseAdminClient();

  const { data: rows } = await admin
    .from("deliverables")
    .select(
      "*, contributors(reddit_username), brand_accounts(reddit_username), deliverable_events(*)"
    )
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  return (rows ?? []).map((row) => {
    const contrib = row.contributors as { reddit_username?: string } | null;
    const brand = row.brand_accounts as { reddit_username?: string } | null;
    const events = ((row.deliverable_events as DeliverableEventRow[]) ?? []).sort(
      (a, b) => b.created_at.localeCompare(a.created_at)
    );

    const publisher_label =
      row.publisher_type === "contributor"
        ? `Contributor (${contrib?.reddit_username ?? "Assigned"})`
        : `Brand (${brand?.reddit_username ?? "Official"})`;

    return {
      id: row.id as string,
      project_id: row.project_id as string,
      type: row.type as DeliverableType,
      subreddit: row.subreddit as string,
      draft: row.draft as string | null,
      disclosure_text: row.disclosure_text as string | null,
      publisher_type: row.publisher_type as DeliverableRow["publisher_type"],
      contributor_id: row.contributor_id as string | null,
      brand_account_id: row.brand_account_id as string | null,
      status: row.status as DeliverableStatus,
      due_date: row.due_date as string | null,
      live_url: row.live_url as string | null,
      published_at: row.published_at as string | null,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      publisher_label,
      events,
    };
  });
}

export interface ClientProjectOverview {
  projectId: string;
  brandName: string;
  packageName: string;
  status: string;
  quota: ProjectQuotaSummary;
  progress: ProjectProgress;
  brandAccounts: { id: string; reddit_username: string; status: string }[];
}

export async function getClientDashboardData(clientId: string) {
  const admin = createSupabaseAdminClient();

  const { data: projects } = await admin
    .from("projects")
    .select("id, brand_name, status, orders!projects_order_id_fkey(package_name, post_quota, comment_quota)")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  const projectOverviews: ClientProjectOverview[] = await Promise.all(
    (projects ?? []).map(async (p) => {
      const order = p.orders as {
        package_name?: string;
        post_quota?: number;
        comment_quota?: number;
      } | null;

      const [rpcRes, deliverablesRes, brandRes, assignRes] = await Promise.all([
        admin.rpc("get_project_quota_summary", { p_project_id: p.id }),
        admin
          .from("deliverables")
          .select("type, status")
          .eq("project_id", p.id),
        admin
          .from("project_brand_accounts")
          .select("brand_accounts(id, reddit_username, status)")
          .eq("project_id", p.id),
        admin
          .from("assignments")
          .select("contributors(id, reddit_username, status)")
          .eq("project_id", p.id),
      ]);

      const q = Array.isArray(rpcRes.data)
        ? (rpcRes.data[0] as ProjectQuotaSummary | undefined)
        : undefined;
      const postQuota = q?.post_quota ?? order?.post_quota ?? 0;
      const commentQuota = q?.comment_quota ?? order?.comment_quota ?? 0;

      const assignedBrandAccounts = (brandRes.data ?? [])
        .map((row) => {
          const ba = row.brand_accounts as {
            id?: string;
            reddit_username?: string;
            status?: string;
          } | null;
          return {
            id: ba?.id ?? "",
            reddit_username: ba?.reddit_username ?? "",
            status: ba?.status ?? "active",
          };
        })
        .filter((a) => a.id && a.reddit_username);

      const assignedAgencyAccounts = (assignRes.data ?? [])
        .map((row) => {
          const c = row.contributors as {
            id?: string;
            reddit_username?: string;
            status?: string;
          } | null;
          return {
            id: c?.id ?? "",
            reddit_username: c?.reddit_username ?? "",
            status: c?.status ?? "active",
          };
        })
        .filter((a) => a.id && a.reddit_username);

      const brandAccounts = [...assignedAgencyAccounts, ...assignedBrandAccounts];

      return {
        projectId: p.id as string,
        brandName: p.brand_name as string,
        packageName: order?.package_name ?? "Package",
        status: p.status as string,
        quota: q ?? {
          post_quota: postQuota,
          posts_used: 0,
          posts_published: 0,
          comment_quota: commentQuota,
          comments_used: 0,
          comments_published: 0,
        },
        progress: computeProjectProgress(
          (deliverablesRes.data ?? []) as {
            type: DeliverableType;
            status: DeliverableStatus;
          }[],
          postQuota,
          commentQuota
        ),
        brandAccounts,
      };
    })
  );

  const projectIds = projectOverviews.map((p) => p.projectId);
  let awaitingReviewCount = 0;
  let recentEvents: (DeliverableEventRow & {
    subreddit: string;
    brand_name: string;
  })[] = [];

  if (projectIds.length > 0) {
    const { count } = await admin
      .from("deliverables")
      .select("id", { count: "exact", head: true })
      .in("project_id", projectIds)
      .eq("status", "client_review");
    awaitingReviewCount = count ?? 0;

    const { data: eventsData } = await admin
      .from("deliverable_events")
      .select("*, deliverables!inner(subreddit, project_id, projects!inner(brand_name))")
      .in("deliverables.project_id", projectIds)
      .order("created_at", { ascending: false })
      .limit(10);

    recentEvents = (eventsData ?? []).map((ev) => {
      const deliv = ev.deliverables as {
        subreddit?: string;
        projects?: { brand_name?: string };
      } | null;
      return {
        id: ev.id as string,
        deliverable_id: ev.deliverable_id as string,
        actor_id: ev.actor_id as string | null,
        from_status: ev.from_status as string | null,
        to_status: ev.to_status as string,
        note: ev.note as string | null,
        created_at: ev.created_at as string,
        updated_at: ev.updated_at as string,
        subreddit: deliv?.subreddit ?? "",
        brand_name: deliv?.projects?.brand_name ?? "",
      };
    });
  }

  return {
    projects: projectOverviews,
    awaitingReviewCount,
    recentEvents,
  };
}

export async function listClientDeliverables(params: {
  clientId: string;
  type?: DeliverableType | "all";
  status?: DeliverableStatus | "all";
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 15));
  const admin = createSupabaseAdminClient();

  let query = admin
    .from("deliverables")
    .select(
      "*, projects!inner(client_id, brand_name), contributors(reddit_username), brand_accounts(reddit_username), deliverable_events(*)",
      { count: "exact" }
    )
    .eq("projects.client_id", params.clientId)
    .order("created_at", { ascending: false });

  if (params.type && params.type !== "all") {
    query = query.eq("type", params.type);
  }
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  const items: ClientDeliverableItem[] = (data ?? []).map((row) => {
    const project = row.projects as { brand_name?: string } | null;
    const contrib = row.contributors as { reddit_username?: string } | null;
    const brand = row.brand_accounts as { reddit_username?: string } | null;
    const events = ((row.deliverable_events as DeliverableEventRow[]) ?? []).sort(
      (a, b) => b.created_at.localeCompare(a.created_at)
    );

    const publisher_label =
      row.publisher_type === "contributor"
        ? `Contributor (${contrib?.reddit_username ?? "Verified"})`
        : `Brand Account (${brand?.reddit_username ?? "Official"})`;

    return {
      id: row.id as string,
      project_id: row.project_id as string,
      type: row.type as DeliverableType,
      subreddit: row.subreddit as string,
      draft: row.draft as string | null,
      disclosure_text: row.disclosure_text as string | null,
      publisher_type: row.publisher_type as DeliverableRow["publisher_type"],
      contributor_id: null, // Never expose internal contributor IDs to clients
      brand_account_id: row.brand_account_id as string | null,
      status: row.status as DeliverableStatus,
      due_date: row.due_date as string | null,
      live_url: row.live_url as string | null,
      published_at: row.published_at as string | null,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      project_brand_name: project?.brand_name ?? "Project",
      publisher_label,
      events,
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
