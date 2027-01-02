"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  createAdminTaskAction,
  updateAdminTaskProgressAction,
} from "@/features/tasks/actions";
import type { ProjectTaskItem, TaskStatus, TaskType } from "@/features/tasks/queries";
import type { AdminOrderBoardItem } from "@/features/projects/queries";
import { GuaranteeBadge } from "@/components/guarantee-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type WorkFilter = "today" | "active_guarantee" | "removed" | "pending" | "all";

export function AdminDailyWork({
  initialTasks,
  orders,
}: {
  initialTasks: ProjectTaskItem[];
  orders: AdminOrderBoardItem[];
}) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<WorkFilter>("today");
  const [showLogForm, setShowLogForm] = React.useState(false);

  // Quick-log form state (for Telegram or direct work)
  const [projectId, setProjectId] = React.useState(orders[0]?.projectId ?? "");
  const [taskType, setTaskType] = React.useState<TaskType>("comment_idea");
  const [title, setTitle] = React.useState("");
  const [subreddit, setSubreddit] = React.useState("");
  const [contributorId, setContributorId] = React.useState("");
  const [liveUrl, setLiveUrl] = React.useState("");
  const [adminNote, setAdminNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [formMsg, setFormMsg] = React.useState<{ ok: boolean; text: string } | null>(
    null
  );

  const [nowMs] = React.useState(() => Date.now());

  const selectedOrder = React.useMemo(
    () => orders.find((o) => o.projectId === projectId) ?? null,
    [orders, projectId]
  );

  const stats = React.useMemo(() => {
    const todayKey = new Date(nowMs).toDateString();
    let doneToday = 0;
    let activeGuarantee = 0;
    let removed = 0;
    let pending = 0;

    for (const t of initialTasks) {
      if (t.status === "completed") {
        const doneDate = t.guarantee_started_at ?? t.updated_at;
        if (new Date(doneDate).toDateString() === todayKey) {
          doneToday += 1;
        }
        if (
          t.guarantee_expires_at &&
          new Date(t.guarantee_expires_at).getTime() > nowMs
        ) {
          activeGuarantee += 1;
        }
      } else if (t.status === "removed") {
        removed += 1;
      } else {
        pending += 1;
      }
    }

    return { doneToday, activeGuarantee, removed, pending };
  }, [initialTasks, nowMs]);

  const filteredTasks = React.useMemo(() => {
    const todayKey = new Date(nowMs).toDateString();
    switch (filter) {
      case "today":
        return initialTasks.filter((t) => {
          if (t.status !== "completed") return false;
          const d = t.guarantee_started_at ?? t.updated_at;
          return new Date(d).toDateString() === todayKey;
        });
      case "active_guarantee":
        return initialTasks.filter(
          (t) =>
            t.status === "completed" &&
            t.guarantee_expires_at &&
            new Date(t.guarantee_expires_at).getTime() > nowMs
        );
      case "removed":
        return initialTasks.filter((t) => t.status === "removed");
      case "pending":
        return initialTasks.filter(
          (t) =>
            t.status === "submitted" ||
            t.status === "in_progress" ||
            t.status === "needs_info"
        );
      default:
        return initialTasks;
    }
  }, [filter, initialTasks, nowMs]);

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    setSubmitting(true);
    setFormMsg(null);
    const res = await createAdminTaskAction({
      projectId,
      taskType,
      title,
      subreddit: subreddit.trim() || undefined,
      contributorId: contributorId || undefined,
      status: "completed",
      liveUrl: liveUrl.trim() || undefined,
      adminNote: adminNote.trim() || undefined,
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormMsg({ ok: false, text: res.error.message });
      return;
    }
    setTitle("");
    setSubreddit("");
    setLiveUrl("");
    setAdminNote("");
    setContributorId("");
    setFormMsg({
      ok: true,
      text: "Work logged as Done — 7-day guarantee timer started.",
    });
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Daily Work &amp; 7-Day Guarantee
          </h1>
          <p className="mt-1 text-sm text-muted">
            Log tasks completed today, track 7-day guarantee timers, and handle
            any removed posts/comments.
          </p>
        </div>

        <Button onClick={() => setShowLogForm((v) => !v)}>
          <Plus className="mr-1.5 h-4 w-4" />
          {showLogForm ? "Close Form" : "Log Done Work"}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-muted">
                Done Today
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#10b981]" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-[#10b981]">
              {stats.doneToday}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-muted">
                Active 7d Timers
              </span>
              <Clock className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-foreground">
              {stats.activeGuarantee}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-muted">
                Removed / Redo
              </span>
              <ShieldAlert className="h-4 w-4 text-[#ed774e]" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-[#ed774e]">
              {stats.removed}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-muted">
                To Do Queue
              </span>
              <RefreshCw className="h-4 w-4 text-muted" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-foreground">
              {stats.pending}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Log Done Work Form */}
      {showLogForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Log Completed Work</CardTitle>
            <CardDescription>
              Add a post or comment you finished for a client and immediately
              start its 7-day guarantee timer.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogSubmit} className="grid gap-3 sm:grid-cols-2">
              {formMsg ? (
                <div
                  className={`rounded-[var(--radius)] border px-3 py-2 text-xs sm:col-span-2 ${
                    formMsg.ok
                      ? "border-success/40 bg-success/10 text-success"
                      : "border-danger/40 bg-danger/10 text-danger"
                  }`}
                >
                  {formMsg.text}
                </div>
              ) : null}

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted">
                  Client *
                </label>
                <select
                  value={projectId}
                  onChange={(e) => {
                    setProjectId(e.target.value);
                    setContributorId("");
                  }}
                  required
                  className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-sm text-foreground"
                >
                  {orders.map((o) => (
                    <option key={o.projectId} value={o.projectId}>
                      {o.client.username || o.client.name} ({o.assignedContributors.length} acc)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted">
                  Account Used (optional)
                </label>
                <select
                  value={contributorId}
                  onChange={(e) => setContributorId(e.target.value)}
                  className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">Select assigned account...</option>
                  {(selectedOrder?.assignedContributors ?? []).map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.reddit_username} ({acc.karma ?? 0} karma)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted">Type</label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as TaskType)}
                  className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="comment_idea">Reddit Comment</option>
                  <option value="post_idea">Reddit Post</option>
                  <option value="general_task">General Task</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted">
                  Subreddit
                </label>
                <input
                  type="text"
                  value={subreddit}
                  onChange={(e) => setSubreddit(e.target.value)}
                  placeholder="r/SaaS"
                  className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-sm text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-xs font-medium text-muted">
                  What was posted / summary *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Commented on CRM comparison thread in r/SaaS"
                  className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-sm text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted">
                  Live Reddit URL
                </label>
                <input
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://www.reddit.com/r/..."
                  className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-sm text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted">
                  Note for Client (optional)
                </label>
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Any notes..."
                  className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end sm:col-span-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : "Save & Start 7d Timer"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "today", label: `Done Today (${stats.doneToday})` },
          {
            key: "active_guarantee",
            label: `Active 7d Guarantee (${stats.activeGuarantee})`,
          },
          { key: "removed", label: `Removed / Redo (${stats.removed})` },
          { key: "pending", label: `To Do (${stats.pending})` },
          { key: "all", label: `All (${initialTasks.length})` },
        ].map((item) => (
          <Button
            key={item.key}
            size="sm"
            variant={filter === item.key ? "primary" : "outline"}
            onClick={() => setFilter(item.key as WorkFilter)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* Work List */}
      {filteredTasks.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted">
            No items in this view. Click &ldquo;Log Done Work&rdquo; to record
            today&apos;s posts or comments.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredTasks.map((task) => (
            <DailyWorkRow
              key={task.id}
              task={task}
              onUpdated={() => router.refresh()}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DailyWorkRow({
  task,
  onUpdated,
}: {
  task: ProjectTaskItem;
  onUpdated: () => void;
}) {
  const [liveUrl, setLiveUrl] = React.useState(task.live_url ?? "");
  const [busy, setBusy] = React.useState(false);

  async function transition(nextStatus: TaskStatus) {
    setBusy(true);
    await updateAdminTaskProgressAction({
      taskId: task.id,
      status: nextStatus,
      liveUrl: liveUrl.trim() || undefined,
      adminNote: task.admin_note ?? undefined,
    });
    setBusy(false);
    onUpdated();
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href={`/admin/projects/${task.project_id}`}
                className="font-semibold text-primary hover:underline"
              >
                {task.project_name}
              </Link>
              <Badge variant="neutral">
                {task.task_type.replace("_", " ").toUpperCase()}
              </Badge>
              {task.subreddit ? (
                <Badge variant="neutral">{task.subreddit}</Badge>
              ) : null}
              {task.redo_count > 0 ? (
                <Badge variant="warning">Redo #{task.redo_count}</Badge>
              ) : null}
            </div>
            <h3 className="font-semibold text-foreground">{task.title}</h3>
            <GuaranteeBadge
              status={task.status}
              guaranteeExpiresAt={task.guarantee_expires_at}
              removedWithinGuarantee={task.removed_within_guarantee}
              showDetail
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {task.live_url ? (
              <a
                href={task.live_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-[#10b981]/30 bg-[#10b981]/10 px-2.5 py-1 text-xs font-medium text-[#10b981]"
              >
                Live Link <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}

            {task.status === "completed" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void transition("removed")}
              >
                Mark Removed (Redo)
              </Button>
            ) : null}
          </div>
        </div>

        {task.status !== "completed" ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <input
              type="url"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="Paste live Reddit URL..."
              className="h-8 min-w-[220px] flex-1 rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs text-foreground"
            />
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => void transition("completed")}
            >
              {task.status === "removed"
                ? "Redo & Mark Done (New 7d Timer)"
                : "Mark Done (Start 7d Timer)"}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
