"use client";

import * as React from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Search,
  X,
} from "lucide-react";
import type {
  ProjectTaskItem,
  TaskStatus,
  TaskType,
} from "@/features/tasks/queries";
import { UploadTaskModalButton } from "@/features/tasks/components/upload-task-modal";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { GuaranteeBadge } from "@/components/guarantee-badge";
import { RealtimeRefresh } from "@/components/realtime-refresh";

const PAGE_SIZE = 9;

const statusBadgeMap: Record<
  TaskStatus,
  { label: string; variant: BadgeVariant; dot: string }
> = {
  submitted: { label: "Submitted", variant: "neutral", dot: "bg-[#a1a1aa]" },
  in_progress: { label: "In Progress", variant: "primary", dot: "bg-[#ed774e]" },
  completed: { label: "Completed", variant: "success", dot: "bg-[#10b981]" },
  needs_info: { label: "Needs Info", variant: "warning", dot: "bg-[#f59e0b]" },
  removed: { label: "Removed · Redo", variant: "danger", dot: "bg-[#ef4444]" },
};

const typeLabelMap: Record<TaskType, string> = {
  comment_idea: "Comment Idea",
  post_idea: "Post Idea",
  general_task: "Task / PDF",
};

export function ClientTasksManager({
  projects,
  initialTasks,
}: {
  projects: { id: string; brand_name: string }[];
  initialTasks: ProjectTaskItem[];
}) {
  const [activeView, setActiveView] = React.useState<"work" | "requests">(
    "work"
  );
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | TaskStatus>(
    "all"
  );
  const [typeFilter, setTypeFilter] = React.useState<"all" | TaskType>("all");
  const [page, setPage] = React.useState(1);
  const [selectedTask, setSelectedTask] =
    React.useState<ProjectTaskItem | null>(null);

  React.useEffect(() => {
    if (!selectedTask) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedTask(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTask]);

  const workItems = React.useMemo(
    () => initialTasks.filter((t) => !t.is_client_request),
    [initialTasks]
  );
  const requestItems = React.useMemo(
    () => initialTasks.filter((t) => t.is_client_request),
    [initialTasks]
  );
  const activeList = activeView === "work" ? workItems : requestItems;

  const counts = React.useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let submitted = 0;
    let removed = 0;

    for (const t of activeList) {
      if (t.status === "completed") completed += 1;
      else if (t.status === "in_progress") inProgress += 1;
      else if (t.status === "removed") removed += 1;
      else submitted += 1;
    }

    return {
      total: activeList.length,
      completed,
      inProgress,
      submitted,
      removed,
    };
  }, [activeList]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeList.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (typeFilter !== "all" && t.task_type !== typeFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.subreddit ?? "").toLowerCase().includes(q) ||
        (t.details ?? "").toLowerCase().includes(q) ||
        (t.admin_note ?? "").toLowerCase().includes(q)
      );
    });
  }, [activeList, search, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <RealtimeRefresh
        channelName="portal-progress"
        tables="project_tasks"
      />

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-gradient-to-br from-[#141416] via-[#18181b] to-[#141416] px-6 py-6 shadow-xl shadow-black/40 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ed774e]">
              Campaign Progress &amp; 7-Day Guarantee
            </span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#fafafa] sm:text-3xl">
              Work <span className="kl-gradient-text">Progress</span>
            </h1>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              See what we have completed, check live{" "}
              <span className="kl-highlight">7-day guarantee timers</span>, or
              upload a new task.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[#27272a] bg-[#09090b] px-4 py-2 text-center">
              <p className="font-mono text-lg font-bold text-[#fafafa]">
                {counts.total}
              </p>
              <p className="font-mono text-[10px] uppercase text-[#71717a]">
                Total
              </p>
            </div>
            <div className="rounded-xl border border-[#27272a] bg-[#09090b] px-4 py-2 text-center">
              <p className="font-mono text-lg font-bold text-[#34d399]">
                {counts.completed}
              </p>
              <p className="font-mono text-[10px] uppercase text-[#71717a]">
                Done
              </p>
            </div>
            <UploadTaskModalButton
              projects={projects}
              buttonLabel="+ Upload Task / PDF"
              variant="primary"
            />
          </div>
        </div>
      </div>

      {/* View Tabs: Work Done vs My Requests */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveView("work");
            setStatusFilter("all");
            setPage(1);
          }}
          className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            activeView === "work"
              ? "kl-gradient-bg text-white shadow-md shadow-[#e9372f]/20"
              : "border border-[#27272a] bg-[#141416] text-[#a1a1aa] hover:text-[#fafafa]"
          }`}
        >
          Work Done ({workItems.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView("requests");
            setStatusFilter("all");
            setPage(1);
          }}
          className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            activeView === "requests"
              ? "kl-gradient-bg text-white shadow-md shadow-[#e9372f]/20"
              : "border border-[#27272a] bg-[#141416] text-[#a1a1aa] hover:text-[#fafafa]"
          }`}
        >
          My Requests &amp; PDFs ({requestItems.length})
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#27272a] bg-[#141416] p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search tasks, subreddits, or updates..."
              className="h-9 w-full rounded-lg border border-[#27272a] bg-[#09090b] pr-3 pl-9 text-xs text-[#fafafa] placeholder:text-[#71717a] focus:border-[#e9372f] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as "all" | TaskType);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#27272a] bg-[#09090b] px-3 text-xs font-medium text-[#fafafa]"
          >
            <option value="all">All Types</option>
            <option value="comment_idea">Comment Ideas</option>
            <option value="post_idea">Post Ideas</option>
            <option value="general_task">Tasks / PDFs</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "all", label: `All (${counts.total})` },
            { key: "completed", label: `Done (${counts.completed})` },
            { key: "in_progress", label: `In Progress (${counts.inProgress})` },
            { key: "submitted", label: `Submitted (${counts.submitted})` },
            { key: "removed", label: `Removed / Redo (${counts.removed})` },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setStatusFilter(opt.key as "all" | TaskStatus);
                setPage(1);
              }}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === opt.key
                  ? "bg-[#e9372f] text-white"
                  : "border border-[#27272a] bg-[#09090b] text-[#a1a1aa] hover:text-[#fafafa]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Grid Cards */}
      {pageItems.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#27272a] bg-[#141416] p-8 text-center">
          <FileText className="h-9 w-9 text-[#71717a]" />
          <p className="text-base font-semibold text-[#fafafa]">
            {initialTasks.length === 0
              ? "No tasks or progress items yet"
              : "No items match your filters"}
          </p>
          <p className="max-w-sm text-xs text-[#a1a1aa]">
            {initialTasks.length === 0
              ? "Click Upload Task / PDF above to submit your first post idea, comment brief, or PDF."
              : "Try clearing your search or switching the status filter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((task) => {
            const st = statusBadgeMap[task.status];
            return (
              <div
                key={task.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedTask(task)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedTask(task);
                  }
                }}
                className="group flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-[#27272a] bg-[#141416] p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#e9372f]/60"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-[#27272a] bg-[#09090b] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#ed774e]">
                        {typeLabelMap[task.task_type]}
                      </span>
                      {task.subreddit ? (
                        <span className="font-mono text-[11px] text-[#a1a1aa]">
                          {task.subreddit}
                        </span>
                      ) : null}
                    </div>
                    <Badge variant={st.variant}>
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                      {st.label}
                    </Badge>
                  </div>

                  <h3 className="line-clamp-2 text-sm font-bold text-[#fafafa] group-hover:text-primary">
                    {task.title}
                  </h3>

                  {task.details ? (
                    <p className="line-clamp-2 text-xs leading-5 text-[#a1a1aa]">
                      {task.details}
                    </p>
                  ) : null}

                  <GuaranteeBadge
                    status={task.status}
                    guaranteeExpiresAt={task.guarantee_expires_at}
                    removedWithinGuarantee={task.removed_within_guarantee}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#27272a] pt-3 text-[11px]">
                  <div className="flex items-center gap-2">
                    {task.live_url ? (
                      <span className="inline-flex items-center gap-1 font-medium text-[#10b981]">
                        <CheckCircle2 className="h-3 w-3" />
                        Live Link
                      </span>
                    ) : null}
                    {task.attachment_name ? (
                      <span className="inline-flex items-center gap-1 font-medium text-[#ed774e]">
                        <FileText className="h-3 w-3" />
                        PDF
                      </span>
                    ) : null}
                    {!task.live_url && !task.attachment_name ? (
                      <span
                        suppressHydrationWarning
                        className="font-mono text-[#71717a]"
                      >
                        {new Date(task.created_at).toLocaleDateString("en-US")}
                      </span>
                    ) : null}
                  </div>

                  <span className="inline-flex items-center gap-1 font-semibold text-[#fafafa] group-hover:text-primary">
                    Details
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#27272a] bg-[#141416] px-4 py-3 text-xs">
          <span className="font-mono text-[#a1a1aa]">
            Showing {startIdx + 1}–
            {Math.min(startIdx + PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length} items
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#27272a] bg-[#09090b] px-2.5 font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`h-8 min-w-8 cursor-pointer rounded-lg px-2 font-mono font-semibold transition-colors ${
                  n === safePage
                    ? "bg-[#e9372f] text-white"
                    : "border border-[#27272a] bg-[#09090b] text-[#a1a1aa] hover:text-[#fafafa]"
                }`}
              >
                {n}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#27272a] bg-[#09090b] px-2.5 font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Task Detail Modal */}
      {selectedTask ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-detail-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTask(null);
          }}
        >
          <div className="relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />

            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#ed774e]">
                    {typeLabelMap[selectedTask.task_type]}
                  </span>
                  {selectedTask.subreddit ? (
                    <span className="font-mono text-xs text-muted">
                      {selectedTask.subreddit}
                    </span>
                  ) : null}
                  <Badge variant={statusBadgeMap[selectedTask.status].variant}>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusBadgeMap[selectedTask.status].dot}`}
                    />
                    {statusBadgeMap[selectedTask.status].label}
                  </Badge>
                </div>

                <h2
                  id="task-detail-modal-title"
                  className="text-lg font-bold text-foreground"
                >
                  {selectedTask.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                aria-label="Close details"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border text-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {selectedTask.status === "completed" ||
              selectedTask.status === "removed" ||
              selectedTask.guarantee_expires_at ? (
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <GuaranteeBadge
                    status={selectedTask.status}
                    guaranteeExpiresAt={selectedTask.guarantee_expires_at}
                    removedWithinGuarantee={
                      selectedTask.removed_within_guarantee
                    }
                    showDetail
                  />
                </div>
              ) : null}

              {selectedTask.details ? (
                <div>
                  <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                    Brief / Talking Points
                  </p>
                  <p className="whitespace-pre-wrap rounded-xl border border-border bg-background p-3.5 text-xs leading-5 text-foreground">
                    {selectedTask.details}
                  </p>
                </div>
              ) : null}

              {selectedTask.admin_note ? (
                <div className="rounded-xl border border-[#ed774e]/30 bg-[#ed774e]/5 p-3.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ed774e]">
                    Team Progress Update
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-foreground">
                    {selectedTask.admin_note}
                  </p>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedTask.live_url ? (
                    <a
                      href={selectedTask.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#10b981]/30 bg-[#10b981]/10 px-3 py-1.5 font-mono text-xs font-semibold text-[#10b981] hover:opacity-90"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      View Live Post/Comment
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}

                  {selectedTask.attachment_url ? (
                    <a
                      href={selectedTask.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 font-mono text-xs font-semibold text-foreground hover:border-primary"
                    >
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      {selectedTask.attachment_name || "View PDF"}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>

                <span
                  suppressHydrationWarning
                  className="font-mono text-[11px] text-muted"
                >
                  Added{" "}
                  {new Date(selectedTask.created_at).toLocaleDateString("en-US")}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
