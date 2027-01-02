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

export interface AdminOrderBoardItem {
  projectId: string;
  brandName: string;
  projectStatus: string;
  goals: string | null;
  targetSubreddits: string[];
  dosAndDonts: string | null;
  createdAt: string;
  client: {
    id: string;
    name: string;
    username: string | null;
    telegramHandle: string | null;
  };
  order: {
    id: string;
    packageName: string;
    postQuota: number;
    commentQuota: number;
    source: string;
    paymentStatus: string;
  };
  assignedContributors: {
    id: string;
    name: string;
    reddit_username: string;
    status: ContributorRow["status"];
    karma: number | null;
    account_age_years: number | null;
  }[];
}

export async function listAdminOrdersWithAssignments(): Promise<{
  orders: AdminOrderBoardItem[];
  accounts: {
    id: string;
    name: string;
    reddit_username: string;
    status: ContributorRow["status"];
    karma: number | null;
    account_age_years: number | null;
  }[];
}> {
  const admin = createSupabaseAdminClient();

  const [projectsRes, accountsRes] = await Promise.all([
    admin
      .from("projects")
      .select(
        "id, brand_name, status, goals, target_subreddits, dos_and_donts, created_at, profiles!projects_client_id_fkey(id, name, username, telegram_handle), orders!projects_order_id_fkey(id, package_name, post_quota, comment_quota, source, payment_status), assignments(contributors(id, name, reddit_username, status, karma, account_age_years))"
      )
      .order("created_at", { ascending: false }),
    admin
      .from("contributors")
      .select("id, name, reddit_username, status, karma, account_age_years")
      .neq("status", "suspended")
      .order("karma", { ascending: false, nullsFirst: false })
      .order("account_age_years", { ascending: false, nullsFirst: false }),
  ]);

  const rows = (projectsRes.data ?? []) as unknown as Array<{
    id: string;
    brand_name: string;
    status: string;
    goals: string | null;
    target_subreddits: string[] | null;
    dos_and_donts: string | null;
    created_at: string;
    profiles: {
      id: string;
      name: string;
      username?: string | null;
      telegram_handle: string | null;
    };
    orders: {
      id: string;
      package_name: string;
      post_quota: number;
      comment_quota: number;
      source: string;
      payment_status: string;
    };
    assignments: Array<{
      contributors: {
        id: string;
        name: string;
        reddit_username: string;
        status: ContributorRow["status"];
        karma: number | null;
        account_age_years: number | null;
      } | null;
    }>;
  }>;

  const orders: AdminOrderBoardItem[] = rows.map((p) => ({
    projectId: p.id,
    brandName: p.brand_name,
    projectStatus: p.status,
    goals: p.goals,
    targetSubreddits: p.target_subreddits ?? [],
    dosAndDonts: p.dos_and_donts,
    createdAt: p.created_at,
    client: {
      id: p.profiles?.id ?? "",
      name: p.profiles?.name ?? p.brand_name,
      username: p.profiles?.username ?? null,
      telegramHandle: p.profiles?.telegram_handle ?? null,
    },
    order: {
      id: p.orders?.id ?? "",
      packageName: p.orders?.package_name ?? "Custom Order",
      postQuota: p.orders?.post_quota ?? 0,
      commentQuota: p.orders?.comment_quota ?? 0,
      source: p.orders?.source ?? "other",
      paymentStatus: p.orders?.payment_status ?? "paid",
    },
    assignedContributors: (p.assignments ?? [])
      .map((a) => a.contributors)
      .filter((c): c is NonNullable<typeof c> => Boolean(c)),
  }));

  return {
    orders,
    accounts: (accountsRes.data ?? []) as Array<{
      id: string;
      name: string;
      reddit_username: string;
      status: ContributorRow["status"];
      karma: number | null;
      account_age_years: number | null;
    }>,
  };
}
