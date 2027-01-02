import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { requireRole } from "@/features/auth/session";
import {
  listChatProjectsForClient,
  listProjectMessages,
} from "@/features/chat/queries";
import { ProjectChat } from "@/features/chat/components/project-chat";
import { Badge } from "@/components/ui/badge";

export default async function ClientChatPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string }>;
}) {
  const { userId, profile } = await requireRole("client");
  const params = await searchParams;
  const projects = await listChatProjectsForClient(userId);

  const activeProjectId =
    params.projectId && projects.some((p) => p.id === params.projectId)
      ? params.projectId
      : projects[0]?.id;

  const messages = activeProjectId
    ? (await listProjectMessages(activeProjectId, userId, "client")) ?? []
    : [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-gradient-to-br from-[#141416] via-[#18181b] to-[#141416] px-6 py-6 shadow-xl shadow-black/40 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ed774e]">
          Live Messaging
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#fafafa] sm:text-3xl">
          Project Chat
        </h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">
          Real-time messaging with your campaign team.
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#27272a] bg-[#141416] p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e9372f]/30 bg-[#e9372f]/10 text-[#e9372f]">
            <MessageSquare className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-[#fafafa]">
            No active project chats
          </p>
          <p className="max-w-md text-sm text-[#a1a1aa]">
            Chat becomes available once your campaign is initialized.
          </p>
          <Link
            href="/portal"
            className="mt-2 inline-flex h-9 items-center rounded-lg border border-[#3f3f46] bg-[#09090b] px-4 text-xs font-semibold text-[#fafafa] hover:border-[#e9372f]"
          >
            Back to Dashboard
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <aside className="flex h-fit flex-col gap-2 rounded-2xl border border-[#27272a] bg-[#141416] p-3">
            <p className="px-2 pt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#71717a]">
              Campaigns ({projects.length})
            </p>
            {projects.map((p) => {
              const isSelected = p.id === activeProjectId;
              return (
                <Link
                  key={p.id}
                  href={`/portal/chat?projectId=${p.id}`}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                    isSelected
                      ? "border-[#e9372f]/60 bg-[#e9372f]/10 font-semibold text-[#fafafa]"
                      : "border-transparent bg-[#09090b]/60 text-[#a1a1aa] hover:border-[#27272a] hover:text-[#fafafa]"
                  }`}
                >
                  <span className="truncate">{p.brand_name}</span>
                  {p.unread_count > 0 ? (
                    <Badge variant="primary">{p.unread_count}</Badge>
                  ) : null}
                </Link>
              );
            })}
          </aside>

          {activeProjectId ? (
            <ProjectChat
              key={activeProjectId}
              projectId={activeProjectId}
              currentUserId={userId}
              currentUserName={profile.name}
              currentUserRole="client"
              initialMessages={messages}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
