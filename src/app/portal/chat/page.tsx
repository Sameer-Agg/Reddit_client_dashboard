import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { requireRole } from "@/features/auth/session";
import {
  listChatProjectsForClient,
  listProjectMessages,
} from "@/features/chat/queries";
import { ProjectChat } from "@/features/chat/components/project-chat";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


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
    <div className="flex w-full flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Project Chat</h1>
        <p className="text-sm text-muted">
          Real-time messaging with your agency team.
        </p>
      </div>

      {projects.length === 0 ? (
        <Card>
          <CardContent className="flex min-h-[360px] flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MessageSquare className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-base font-medium">No active project chats</p>
            <p className="max-w-md text-sm text-muted">
              Chat becomes available once your agency administrator initializes
              your project.
            </p>
            <Link
              href="/portal"
              className="mt-2 inline-flex h-9 items-center rounded-[var(--radius)] border border-border px-4 text-xs font-medium hover:bg-background"
            >
              Back to Dashboard
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <aside className="flex flex-col gap-1.5">
            {projects.map((p) => {
              const isSelected = p.id === activeProjectId;
              return (
                <Link
                  key={p.id}
                  href={`/portal/chat?projectId=${p.id}`}
                  className={`flex items-center justify-between rounded-[var(--radius)] border px-3 py-2.5 text-sm ${
                    isSelected
                      ? "border-primary bg-primary/10 font-medium text-primary"
                      : "border-border bg-surface text-foreground hover:bg-background"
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
