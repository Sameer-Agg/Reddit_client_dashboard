"use server";

import crypto from "node:crypto";
import { requireAuth } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizePlainText } from "@/lib/sanitize";
import { err, ok, type ActionResult } from "@/lib/errors";
import { canAccessProjectChat, type ChatMessageItem } from "@/features/chat/queries";
import {
  createChatUploadSchema,
  getExtensionForMime,
  sendMessageSchema,
} from "@/features/chat/schemas";
import { notifyAdmins, notifyUser } from "@/features/notifications/service";

const CHAT_RATE_LIMIT = 30;
const CHAT_WINDOW_MS = 60 * 1000;

export async function createChatUploadUrlAction(input: {
  projectId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}): Promise<
  ActionResult<{ path: string; signedUrl: string; token: string }>
> {
  const { userId, profile } = await requireAuth();
  const parsed = createChatUploadSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid attachment."
    );
  }

  const access = await canAccessProjectChat(
    parsed.data.projectId,
    userId,
    profile.role
  );
  if (!access.allowed) {
    return err("FORBIDDEN", "You do not have access to this project chat.");
  }

  const ext = getExtensionForMime(parsed.data.mimeType);
  const objectPath = `${parsed.data.projectId}/${crypto.randomUUID()}.${ext}`;

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from("chat-attachments")
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    return err("INTERNAL_ERROR", error?.message || "Failed to prepare upload.");
  }

  return ok({
    path: objectPath,
    signedUrl: data.signedUrl,
    token: data.token,
  });
}

export async function sendMessageAction(input: {
  projectId: string;
  body: string;
  attachmentPath?: string;
}): Promise<ActionResult<ChatMessageItem>> {
  const { userId, profile } = await requireAuth();

  const parsed = sendMessageSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid message."
    );
  }

  const access = await canAccessProjectChat(
    parsed.data.projectId,
    userId,
    profile.role
  );
  if (!access.allowed) {
    return err("FORBIDDEN", "You do not have access to this project chat.");
  }

  // Enforce attachment path prefix matches projectId and stays a direct child object
  if (parsed.data.attachmentPath) {
    const prefix = `${parsed.data.projectId}/`;
    const rest = parsed.data.attachmentPath.slice(prefix.length);
    if (
      !parsed.data.attachmentPath.startsWith(prefix) ||
      rest.length === 0 ||
      rest.includes("/") ||
      rest.includes("..")
    ) {
      return err("FORBIDDEN", "Invalid attachment path.");
    }
  }

  const rate = await checkRateLimit(
    `chat:${userId}`,
    CHAT_RATE_LIMIT,
    CHAT_WINDOW_MS
  );
  if (!rate.allowed) {
    return err("RATE_LIMITED", "You are sending messages too quickly.");
  }

  const cleanBody = sanitizePlainText(parsed.data.body);
  const admin = createSupabaseAdminClient();

  const { data: inserted, error } = await admin
    .from("messages")
    .insert({
      project_id: parsed.data.projectId,
      sender_id: userId,
      body: cleanBody,
      attachment_path: parsed.data.attachmentPath || null,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    return err("INTERNAL_ERROR", error?.message || "Failed to send message.");
  }

  let attachmentUrl: string | null = null;
  if (inserted.attachment_path) {
    const { data: signed } = await admin.storage
      .from("chat-attachments")
      .createSignedUrl(inserted.attachment_path as string, 3600);
    attachmentUrl = signed?.signedUrl ?? null;
  }

  // Notify the other party
  if (profile.role === "admin" && access.clientId) {
    await notifyUser({
      userId: access.clientId,
      type: "chat.message",
      title: `New message in ${access.brandName ?? "your project"}`,
      body: cleanBody ? cleanBody.slice(0, 140) : "Sent an attachment",
      link: `/portal/chat?projectId=${parsed.data.projectId}`,
    });
  } else if (profile.role === "client") {
    await notifyAdmins({
      type: "chat.message",
      title: `New client message in ${access.brandName ?? "project"}`,
      body: cleanBody ? cleanBody.slice(0, 140) : "Sent an attachment",
      link: `/admin/projects/${parsed.data.projectId}`,
    });
  }

  return ok({
    id: inserted.id as string,
    project_id: inserted.project_id as string,
    sender_id: inserted.sender_id as string,
    body: inserted.body as string,
    attachment_path: inserted.attachment_path as string | null,
    read_at: inserted.read_at as string | null,
    created_at: inserted.created_at as string,
    updated_at: inserted.updated_at as string,
    sender_name: profile.name,
    sender_role: profile.role,
    attachment_url: attachmentUrl,
  });
}

export async function markProjectMessagesReadAction(
  projectId: string
): Promise<ActionResult<{ marked: true }>> {
  const { userId, profile } = await requireAuth();
  const access = await canAccessProjectChat(projectId, userId, profile.role);
  if (!access.allowed) {
    return err("FORBIDDEN", "Access denied.");
  }

  const admin = createSupabaseAdminClient();
  await admin
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("project_id", projectId)
    .neq("sender_id", userId)
    .is("read_at", null);

  return ok({ marked: true });
}

export async function getSignedAttachmentUrlAction(input: {
  projectId: string;
  attachmentPath: string;
}): Promise<ActionResult<{ url: string }>> {
  const { userId, profile } = await requireAuth();
  const access = await canAccessProjectChat(
    input.projectId,
    userId,
    profile.role
  );
  const prefix = `${input.projectId}/`;
  const rest = input.attachmentPath.slice(prefix.length);
  if (
    !access.allowed ||
    !input.attachmentPath.startsWith(prefix) ||
    rest.length === 0 ||
    rest.includes("/") ||
    rest.includes("..")
  ) {
    return err("FORBIDDEN", "Access denied.");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from("chat-attachments")
    .createSignedUrl(input.attachmentPath, 3600);

  if (error || !data?.signedUrl) {
    return err("NOT_FOUND", "Attachment not found.");
  }
  return ok({ url: data.signedUrl });
}
