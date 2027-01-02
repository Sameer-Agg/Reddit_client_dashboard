import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type TaskType = "comment_idea" | "post_idea" | "general_task";
export type TaskStatus =
  | "submitted"
  | "in_progress"
  | "completed"
  | "needs_info"
  | "removed";

export interface ProjectTaskItem {
  id: string;
  project_id: string;
  project_name: string;
  created_by: string;
  is_client_request: boolean;
  contributor_id: string | null;
  task_type: TaskType;
  title: string;
  subreddit: string | null;
  details: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_url: string | null;
  status: TaskStatus;
  admin_note: string | null;
  live_url: string | null;
  guarantee_started_at: string | null;
  guarantee_expires_at: string | null;
  removed_within_guarantee: boolean;
  redo_count: number;
  created_at: string;
  updated_at: string;
}

async function attachSignedUrls(
  rows: Array<Record<string, unknown>>
): Promise<ProjectTaskItem[]> {
  const admin = createSupabaseAdminClient();
  const paths = rows
    .map((r) => r.attachment_path as string | null)
    .filter((p): p is string => Boolean(p));

  const signedMap = new Map<string, string>();
  if (paths.length > 0) {
    const { data } = await admin.storage
      .from("chat-attachments")
      .createSignedUrls(paths, 3600);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) {
        signedMap.set(item.path, item.signedUrl);
      }
    }
  }

  return rows.map((row) => {
    const proj = row.projects as { brand_name?: string; client_id?: string } | null;
    const attachmentPath = (row.attachment_path as string | null) ?? null;
    const createdBy = row.created_by as string;
    return {
      id: row.id as string,
      project_id: row.project_id as string,
      project_name: proj?.brand_name ?? "Campaign",
      created_by: createdBy,
      is_client_request: Boolean(proj?.client_id && createdBy === proj.client_id),
      contributor_id: (row.contributor_id as string | null) ?? null,
      task_type: row.task_type as TaskType,
      title: row.title as string,
      subreddit: (row.subreddit as string | null) ?? null,
      details: (row.details as string | null) ?? null,
      attachment_path: attachmentPath,
      attachment_name: (row.attachment_name as string | null) ?? null,
      attachment_url: attachmentPath ? signedMap.get(attachmentPath) ?? null : null,
      status: row.status as TaskStatus,
      admin_note: (row.admin_note as string | null) ?? null,
      live_url: (row.live_url as string | null) ?? null,
      guarantee_started_at: (row.guarantee_started_at as string | null) ?? null,
      guarantee_expires_at: (row.guarantee_expires_at as string | null) ?? null,
      removed_within_guarantee: Boolean(row.removed_within_guarantee),
      redo_count: Number(row.redo_count ?? 0),
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
    };
  });
}

export async function listClientTasks(clientId: string): Promise<{
  projects: { id: string; brand_name: string }[];
  tasks: ProjectTaskItem[];
}> {
  const admin = createSupabaseAdminClient();

  const { data: projects } = await admin
    .from("projects")
    .select("id, brand_name")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  const projectList = (projects ?? []) as { id: string; brand_name: string }[];
  if (projectList.length === 0) {
    return { projects: [], tasks: [] };
  }

  const { data: rows, error } = await admin
    .from("project_tasks")
    .select("*, projects!project_tasks_project_id_fkey(brand_name, client_id)")
    .in(
      "project_id",
      projectList.map((p) => p.id)
    )
    .order("created_at", { ascending: false });

  if (error || !rows) {
    return { projects: projectList, tasks: [] };
  }

  return {
    projects: projectList,
    tasks: await attachSignedUrls(rows as Array<Record<string, unknown>>),
  };
}

export async function listProjectTasksForAdmin(
  projectId: string
): Promise<ProjectTaskItem[]> {
  const admin = createSupabaseAdminClient();
  const { data: rows, error } = await admin
    .from("project_tasks")
    .select("*, projects!project_tasks_project_id_fkey(brand_name, client_id)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error || !rows) return [];
  return attachSignedUrls(rows as Array<Record<string, unknown>>);
}

export async function listAllAdminTasks(): Promise<ProjectTaskItem[]> {
  const admin = createSupabaseAdminClient();
  const { data: rows, error } = await admin
    .from("project_tasks")
    .select("*, projects!project_tasks_project_id_fkey(brand_name, client_id)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !rows) return [];
  return attachSignedUrls(rows as Array<Record<string, unknown>>);
}
