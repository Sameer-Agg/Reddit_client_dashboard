import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ContributorStatus } from "@/types/database";

export interface AccountActivityEntry {
  id: string;
  project_id: string;
  contributor_id: string;
  activity_type: "post" | "comment";
  subreddit: string;
  summary: string;
  live_url: string | null;
  status: "published" | "in_progress" | "removed";
  created_at: string;
}

export interface ClientAssignedAccountItem {
  id: string;
  reddit_username: string;
  status: ContributorStatus;
  karma: number | null;
  account_age_years: number | null;
  project_id: string;
  project_name: string;
  activities: AccountActivityEntry[];
}

export async function listClientAssignedAccountsWithActivity(
  clientId: string
): Promise<ClientAssignedAccountItem[]> {
  const admin = createSupabaseAdminClient();

  const { data: projects } = await admin
    .from("projects")
    .select("id, brand_name")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  const projectList = (projects ?? []) as { id: string; brand_name: string }[];
  if (projectList.length === 0) return [];

  const projectIds = projectList.map((p) => p.id);
  const projectNameMap = new Map(projectList.map((p) => [p.id, p.brand_name]));

  const [assignRes, activityRes, delivRes] = await Promise.all([
    admin
      .from("assignments")
      .select(
        "project_id, contributors(id, reddit_username, status, karma, account_age_years)"
      )
      .in("project_id", projectIds),
    admin
      .from("account_activities")
      .select("*")
      .in("project_id", projectIds)
      .order("created_at", { ascending: false }),
    admin
      .from("deliverables")
      .select(
        "id, project_id, contributor_id, type, subreddit, draft, live_url, status, created_at"
      )
      .in("project_id", projectIds)
      .not("contributor_id", "is", null)
      .order("created_at", { ascending: false }),
  ]);

  const activitiesByContrib = new Map<string, AccountActivityEntry[]>();
  const pushActivity = (key: string, entry: AccountActivityEntry) => {
    const list = activitiesByContrib.get(key) ?? [];
    list.push(entry);
    activitiesByContrib.set(key, list);
  };

  for (const row of (activityRes.data ?? []) as AccountActivityEntry[]) {
    pushActivity(`${row.project_id}:${row.contributor_id}`, row);
  }

  for (const d of (delivRes.data ?? []) as Array<{
    id: string;
    project_id: string;
    contributor_id: string | null;
    type: "post" | "comment";
    subreddit: string;
    draft: string | null;
    live_url: string | null;
    status: string;
    created_at: string;
  }>) {
    if (!d.contributor_id) continue;
    pushActivity(`${d.project_id}:${d.contributor_id}`, {
      id: `deliv-${d.id}`,
      project_id: d.project_id,
      contributor_id: d.contributor_id,
      activity_type: d.type,
      subreddit: d.subreddit,
      summary: d.draft || `${d.type} deliverable (${d.status.replace("_", " ")})`,
      live_url: d.live_url,
      status:
        d.status === "published"
          ? "published"
          : d.status === "removed"
            ? "removed"
            : "in_progress",
      created_at: d.created_at,
    });
  }

  const results: ClientAssignedAccountItem[] = [];
  for (const row of (assignRes.data ?? []) as unknown as Array<{
    project_id: string;
    contributors: {
      id: string;
      reddit_username: string;
      status: ContributorStatus;
      karma: number | null;
      account_age_years: number | null;
    } | null;
  }>) {
    if (!row.contributors) continue;
    const c = row.contributors;
    const acts =
      activitiesByContrib.get(`${row.project_id}:${c.id}`) ?? [];
    acts.sort((a, b) => b.created_at.localeCompare(a.created_at));
    results.push({
      id: c.id,
      reddit_username: c.reddit_username,
      status: c.status,
      karma: c.karma,
      account_age_years: c.account_age_years,
      project_id: row.project_id,
      project_name: projectNameMap.get(row.project_id) ?? "Campaign",
      activities: acts,
    });
  }

  return results;
}

export async function listAllAdminAccountActivities(): Promise<
  (AccountActivityEntry & { reddit_username: string })[]
> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("account_activities")
    .select("*, contributors(reddit_username)")
    .order("created_at", { ascending: false })
    .limit(300);

  if (error || !data) return [];

  return (data as unknown as Array<
    AccountActivityEntry & { contributors: { reddit_username?: string } | null }
  >).map((row) => ({
    ...row,
    reddit_username: row.contributors?.reddit_username ?? "Assigned account",
  }));
}
