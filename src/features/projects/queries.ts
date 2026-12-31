import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  BrandAccountRow,
  ContributorRow,
  InternalNoteRow,
  ProjectQuotaSummary,
  ProjectRow,
} from "@/types/database";

export interface ProjectDetailData {
  project: ProjectRow;
  client: { id: string; name: string; company: string | null };
  order: {
    id: string;
    package_id: string;
    package_name: string;
    post_quota: number;
    comment_quota: number;
    source: string;
    payment_status: string;
  };
  quotaSummary: ProjectQuotaSummary;
  assignments: { id: string; contributor: ContributorRow }[];
  availableContributors: ContributorRow[];
  clientBrandAccounts: BrandAccountRow[];
  assignedBrandAccounts: {
    id: string;
    brand_account_id: string;
    reddit_username: string;
    status: BrandAccountRow["status"];
  }[];
  availableBrandAccounts: BrandAccountRow[];
  internalNotes: (InternalNoteRow & { author_name: string })[];
}

export async function getAdminProjectDetail(
  projectId: string
): Promise<ProjectDetailData | null> {
  const admin = createSupabaseAdminClient();

  const { data: project, error } = await admin
    .from("projects")
    .select(
      "*, profiles!projects_client_id_fkey(id, name, company), orders!projects_order_id_fkey(id, package_id, package_name, post_quota, comment_quota, source, payment_status)"
    )
    .eq("id", projectId)
    .single();

  if (error || !project) return null;

  const [quotaRes, assignRes, allContribRes, brandRes, projectBrandRes, notesRes] =
    await Promise.all([
      admin.rpc("get_project_quota_summary", { p_project_id: projectId }),
      admin
        .from("assignments")
        .select("id, contributors(*)")
        .eq("project_id", projectId),
      admin
        .from("contributors")
        .select("*")
        .in("status", ["active", "in_use"])
        .order("name", { ascending: true }),
      admin
        .from("brand_accounts")
        .select("*")
        .eq("client_id", project.client_id)
        .eq("status", "active")
        .order("created_at", { ascending: true }),
      admin
        .from("project_brand_accounts")
        .select("id, brand_account_id, brand_accounts(reddit_username, status)")
        .eq("project_id", projectId),
      admin
        .from("internal_notes")
        .select("*, profiles!internal_notes_author_id_fkey(name)")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false }),
    ]);

  const order = project.orders as ProjectDetailData["order"];
  const quotaRow = Array.isArray(quotaRes.data)
    ? (quotaRes.data[0] as ProjectQuotaSummary | undefined)
    : undefined;

  const quotaSummary: ProjectQuotaSummary = quotaRow ?? {
    post_quota: order.post_quota,
    posts_used: 0,
    posts_published: 0,
    comment_quota: order.comment_quota,
    comments_used: 0,
    comments_published: 0,
  };

  const assignments = (assignRes.data ?? []).map((a) => ({
    id: a.id as string,
    contributor: a.contributors as unknown as ContributorRow,
  }));

  const assignedIds = new Set(assignments.map((a) => a.contributor.id));
  const availableContributors = (
    (allContribRes.data ?? []) as ContributorRow[]
  ).filter((c) => !assignedIds.has(c.id));

  const clientBrandAccounts = (brandRes.data ?? []) as BrandAccountRow[];
  const assignedBrandAccounts = (projectBrandRes.data ?? []).map((row) => {
    const ba = row.brand_accounts as {
      reddit_username?: string;
      status?: BrandAccountRow["status"];
    } | null;
    return {
      id: row.id as string,
      brand_account_id: row.brand_account_id as string,
      reddit_username: ba?.reddit_username ?? "Unknown",
      status: ba?.status ?? "active",
    };
  });
  const assignedBrandIds = new Set(
    assignedBrandAccounts.map((a) => a.brand_account_id)
  );
  const availableBrandAccounts = clientBrandAccounts.filter(
    (ba) => !assignedBrandIds.has(ba.id)
  );

  const internalNotes = (notesRes.data ?? []).map((n) => {
    const author = n.profiles as { name?: string } | null;
    return {
      ...(n as InternalNoteRow),
      author_name: author?.name ?? "Admin",
    };
  });

  return {
    project: {
      id: project.id as string,
      client_id: project.client_id as string,
      order_id: project.order_id as string,
      brand_name: project.brand_name as string,
      goals: project.goals as string | null,
      target_subreddits: (project.target_subreddits as string[]) ?? [],
      keywords: (project.keywords as string[]) ?? [],
      dos_and_donts: project.dos_and_donts as string | null,
      status: project.status as ProjectRow["status"],
      created_at: project.created_at as string,
      updated_at: project.updated_at as string,
    },
    client: project.profiles as ProjectDetailData["client"],
    order,
    quotaSummary,
    assignments,
    availableContributors,
    clientBrandAccounts,
    assignedBrandAccounts,
    availableBrandAccounts,
    internalNotes,
  };
}
