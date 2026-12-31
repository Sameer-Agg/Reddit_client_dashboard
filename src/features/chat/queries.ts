import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { MessageRow, UserRole } from "@/types/database";

export interface ChatMessageItem extends MessageRow {
  sender_name: string;
  sender_role: UserRole;
  attachment_url: string | null;
}

export interface ChatProjectOption {
  id: string;
  brand_name: string;
  status: string;
  unread_count: number;
}

/** Verify whether the user is an admin or the owner of the given project. */
export async function canAccessProjectChat(
  projectId: string,
  userId: string,
  role: UserRole
): Promise<{ allowed: boolean; clientId?: string; brandName?: string }> {
  const admin = createSupabaseAdminClient();
  const { data: project } = await admin
    .from("projects")
    .select("id, client_id, brand_name")
    .eq("id", projectId)
    .single<{ id: string; client_id: string; brand_name: string }>();

  if (!project) return { allowed: false };
  if (role === "admin" || project.client_id === userId) {
    return {
      allowed: true,
      clientId: project.client_id,
      brandName: project.brand_name,
    };
  }
  return { allowed: false };
}

export async function listChatProjectsForClient(
  clientId: string
): Promise<ChatProjectOption[]> {
  const admin = createSupabaseAdminClient();
  const { data: projects } = await admin
    .from("projects")
    .select("id, brand_name, status")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  return Promise.all(
    (projects ?? []).map(async (p) => {
      const { count } = await admin
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("project_id", p.id)
        .neq("sender_id", clientId)
        .is("read_at", null);
      return {
        id: p.id as string,
        brand_name: p.brand_name as string,
        status: p.status as string,
        unread_count: count ?? 0,
      };
    })
  );
}

export async function listProjectMessages(
  projectId: string,
  userId: string,
  role: UserRole
): Promise<ChatMessageItem[] | null> {
  const access = await canAccessProjectChat(projectId, userId, role);
  if (!access.allowed) return null;

  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("messages")
    .select("*, profiles!messages_sender_id_fkey(name, role)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })
    .limit(100);

  return Promise.all(
    (data ?? []).map(async (row) => {
      const sender = row.profiles as { name?: string; role?: UserRole } | null;
      let attachmentUrl: string | null = null;
      if (row.attachment_path) {
        const { data: signed } = await admin.storage
          .from("chat-attachments")
          .createSignedUrl(row.attachment_path as string, 3600);
        attachmentUrl = signed?.signedUrl ?? null;
      }

      return {
        id: row.id as string,
        project_id: row.project_id as string,
        sender_id: row.sender_id as string,
        body: row.body as string,
        attachment_path: row.attachment_path as string | null,
        read_at: row.read_at as string | null,
        created_at: row.created_at as string,
        updated_at: row.updated_at as string,
        sender_name: sender?.name ?? "User",
        sender_role: sender?.role ?? "client",
        attachment_url: attachmentUrl,
      };
    })
  );
}
