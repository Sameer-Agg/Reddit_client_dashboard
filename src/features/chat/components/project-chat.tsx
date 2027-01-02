"use client";

import * as React from "react";
import { Check, CheckCheck, Paperclip, Send } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  createChatUploadUrlAction,
  getSignedAttachmentUrlAction,
  markProjectMessagesReadAction,
  sendMessageAction,
} from "@/features/chat/actions";
import type { ChatMessageItem } from "@/features/chat/queries";
import {
  ALLOWED_CHAT_MIME_TYPES,
  MAX_CHAT_ATTACHMENT_BYTES,
} from "@/features/chat/schemas";
import type { MessageRow, UserRole } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ProjectChat({
  projectId,
  currentUserId,
  currentUserName,
  currentUserRole,
  initialMessages,
}: {
  projectId: string;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: UserRole;
  initialMessages: ChatMessageItem[];
}) {
  const [messages, setMessages] =
    React.useState<ChatMessageItem[]>(initialMessages);
  const [body, setBody] = React.useState("");
  const [pendingAttachment, setPendingAttachment] = React.useState<{
    path: string;
    name: string;
  } | null>(null);
  const [typingName, setTypingName] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const bottomRef = React.useRef<HTMLDivElement>(null);
  const typingTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const channelRef = React.useRef<ReturnType<
    ReturnType<typeof createSupabaseBrowserClient>["channel"]
  > | null>(null);

  // Mark unread messages as read when opening a project chat
  React.useEffect(() => {
    void markProjectMessagesReadAction(projectId);
  }, [projectId]);

  // Scroll to bottom on new messages
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Subscribe to Supabase Realtime Postgres Changes + Typing Broadcast
  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`project-chat:${projectId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `project_id=eq.${projectId}`,
        },
        async (payload) => {
          const row = payload.new as MessageRow;
          let attachmentUrl: string | null = null;
          if (row.attachment_path) {
            const signed = await getSignedAttachmentUrlAction({
              projectId,
              attachmentPath: row.attachment_path,
            });
            if (signed.ok) attachmentUrl = signed.data.url;
          }

          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            const isSelf = row.sender_id === currentUserId;
            return [
              ...prev,
              {
                ...row,
                sender_name: isSelf
                  ? currentUserName
                  : currentUserRole === "admin"
                    ? "Client"
                    : "Agency Team",
                sender_role: isSelf
                  ? currentUserRole
                  : currentUserRole === "admin"
                    ? "client"
                    : "admin",
                attachment_url: attachmentUrl,
              },
            ];
          });

          if (row.sender_id !== currentUserId) {
            void markProjectMessagesReadAction(projectId);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `project_id=eq.${projectId}`,
        },
        (payload) => {
          const updated = payload.new as MessageRow;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updated.id ? { ...m, read_at: updated.read_at } : m
            )
          );
        }
      )
      .on("broadcast", { event: "new_message" }, (payload) => {
        const msg = payload.payload as ChatMessageItem;
        if (!msg?.id) return;
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
        if (msg.sender_id !== currentUserId) {
          void markProjectMessagesReadAction(projectId).then(() => {
            void channel.send({
              type: "broadcast",
              event: "messages_read",
              payload: { readerId: currentUserId, readAt: new Date().toISOString() },
            });
          });
        }
      })
      .on("broadcast", { event: "messages_read" }, (payload) => {
        const data = payload.payload as { readerId?: string; readAt?: string };
        if (!data?.readerId || data.readerId === currentUserId) return;
        setMessages((prev) =>
          prev.map((m) =>
            m.sender_id === currentUserId && !m.read_at
              ? { ...m, read_at: data.readAt ?? new Date().toISOString() }
              : m
          )
        );
      })
      .on("broadcast", { event: "typing" }, (payload) => {
        const data = payload.payload as { userId?: string; name?: string };
        if (data.userId && data.userId !== currentUserId) {
          setTypingName(data.name ?? "Someone");
          if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => setTypingName(null), 3000);
        }
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [projectId, currentUserId, currentUserName, currentUserRole]);

  const broadcastTyping = () => {
    void channelRef.current?.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: currentUserId, name: currentUserName },
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (
      !ALLOWED_CHAT_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_CHAT_MIME_TYPES)[number]
      )
    ) {
      setError("Only PNG, JPEG, WebP, or PDF files are allowed.");
      return;
    }
    if (file.size > MAX_CHAT_ATTACHMENT_BYTES) {
      setError("File must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    const prep = await createChatUploadUrlAction({
      projectId,
      fileName: file.name,
      mimeType: file.type,
      fileSize: file.size,
    });

    if (!prep.ok) {
      setUploading(false);
      setError(prep.error.message);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const { error: uploadErr } = await supabase.storage
      .from("chat-attachments")
      .uploadToSignedUrl(prep.data.path, prep.data.token, file);

    setUploading(false);
    if (uploadErr) {
      setError(uploadErr.message);
      return;
    }

    setPendingAttachment({ path: prep.data.path, name: file.name });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() && !pendingAttachment) return;

    setSending(true);
    setError(null);
    const res = await sendMessageAction({
      projectId,
      body,
      attachmentPath: pendingAttachment?.path,
    });
    setSending(false);

    if (!res.ok) {
      setError(res.error.message);
      return;
    }

    setMessages((prev) =>
      prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]
    );
    void channelRef.current?.send({
      type: "broadcast",
      event: "new_message",
      payload: res.data,
    });
    setBody("");
    setPendingAttachment(null);
  };

  return (
    <div className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-[#27272a] bg-[#141416] shadow-xl shadow-black/40">
      {/* Chat Header */}
      <div className="flex items-center justify-between border-b border-[#27272a] bg-[#09090b]/70 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#10b981]" />
          <span className="text-sm font-semibold text-[#fafafa]">
            Campaign Team
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#71717a]">
          Real-time · Attachments up to 5 MB
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium text-[#fafafa]">
              No messages yet
            </p>
            <p className="max-w-xs text-xs text-[#71717a]">
              Send a message or attach a brief/screenshot below to start the
              conversation.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.sender_id === currentUserId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    isOwn
                      ? "kl-gradient-bg text-white shadow-sm"
                      : "border border-[#27272a] bg-[#09090b] text-[#fafafa]"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] opacity-80">
                    <span className="font-semibold">{msg.sender_name}</span>
                    <span suppressHydrationWarning>
                      {new Date(msg.created_at).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  {msg.body ? (
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                  ) : null}
                  {msg.attachment_url ? (
                    <a
                      href={msg.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs underline"
                    >
                      <Paperclip className="h-3 w-3" aria-hidden="true" />
                      View attachment
                    </a>
                  ) : null}
                </div>
                {isOwn ? (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted">
                    {msg.read_at ? (
                      <>
                        <CheckCheck className="h-3 w-3 text-primary" />
                        Read
                      </>
                    ) : (
                      <>
                        <Check className="h-3 w-3" />
                        Sent
                      </>
                    )}
                  </span>
                ) : null}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {typingName ? (
        <div className="px-4 py-1 text-xs text-muted">
          {typingName} is typing...
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mx-4 mb-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-1.5 text-xs text-danger"
        >
          {error}
        </div>
      ) : null}

      {pendingAttachment ? (
        <div className="mx-4 mb-2 flex items-center justify-between rounded-[var(--radius)] border border-border bg-background px-3 py-1.5 text-xs">
          <span>Attached: {pendingAttachment.name}</span>
          <button
            type="button"
            onClick={() => setPendingAttachment(null)}
            className="text-danger hover:underline cursor-pointer"
          >
            Remove
          </button>
        </div>
      ) : null}

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <label className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-border hover:bg-background">
          <Paperclip className="h-4 w-4 text-muted" aria-hidden="true" />
          <span className="sr-only">Attach file</span>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.pdf"
            onChange={handleFileChange}
            disabled={uploading || sending}
            className="hidden"
          />
        </label>

        <Input
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            broadcastTyping();
          }}
          placeholder={
            uploading ? "Uploading attachment..." : "Write a message..."
          }
          aria-label="Message text"
          disabled={sending}
        />

        <Button type="submit" disabled={sending || uploading}>
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Send</span>
        </Button>
      </form>
    </div>
  );
}
