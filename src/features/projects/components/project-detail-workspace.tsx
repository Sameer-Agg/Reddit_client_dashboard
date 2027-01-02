"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Check,
  ExternalLink,
  FileText,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import {
  assignContributorAction,
  createInternalNoteAction,
  releaseUnusedAccountsAction,
  setProjectAccountsAction,
  unassignContributorAction,
  updateProjectStatusAction,
} from "@/features/projects/actions";
import { GuaranteeBadge } from "@/components/guarantee-badge";
import { updateProjectPlanAction } from "@/features/packages/actions";
import {
  createAccountActivityAction,
  deleteAccountActivityAction,
} from "@/features/accounts/actions";
import {
  createAdminTaskAction,
  updateAdminTaskProgressAction,
} from "@/features/tasks/actions";
import type { ProjectDetailData } from "@/features/projects/queries";
import type { AccountActivityEntry } from "@/features/accounts/queries";
import type {
  ProjectTaskItem,
  TaskStatus,
  TaskType,
} from "@/features/tasks/queries";
import type {
  ContributorRow,
  PackageRow,
} from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";

export interface ProjectAccountOption {
  id: string;
  name: string;
  reddit_username: string;
  status: ContributorRow["status"];
  karma: number | null;
  account_age_years: number | null;
}

export function ProjectDetailWorkspace({
  detail,
  packages,
  allAccounts,
  assignedElsewhereIds,
  initialTasks,
  initialActivities,
}: {
  detail: ProjectDetailData;
  packages: PackageRow[];
  allAccounts: ProjectAccountOption[];
  assignedElsewhereIds: string[];
  initialTasks: ProjectTaskItem[];
  initialActivities: (AccountActivityEntry & { reddit_username: string })[];
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<
    "work" | "requests" | "accounts" | "activity" | "overview" | "notes"
  >("work");
  const [showPlanEditor, setShowPlanEditor] = React.useState(false);
  const [selectedContributorId, setSelectedContributorId] = React.useState("");
  const [planPackageId, setPlanPackageId] = React.useState(
    detail.order.package_id ?? detail.order.id
  );
  const [planPostQuota, setPlanPostQuota] = React.useState(
    String(detail.order.post_quota)
  );
  const [planCommentQuota, setPlanCommentQuota] = React.useState(
    String(detail.order.comment_quota)
  );
  const [savingPlan, setSavingPlan] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [noteState, noteAction, isSavingNote] = React.useActionState(
    async (
      prev: Awaited<ReturnType<typeof createInternalNoteAction>> | null,
      fd: FormData
    ) => {
      const res = await createInternalNoteAction(prev, fd);
      if (res.ok) {
        setFeedback({ type: "success", text: "Internal note added." });
      }
      return res;
    },
    null
  );

  const { quotaSummary } = detail;

  const [nowMs] = React.useState(() => Date.now());

  const workItems = React.useMemo(
    () => initialTasks.filter((t) => !t.is_client_request),
    [initialTasks]
  );
  const requestItems = React.useMemo(
    () => initialTasks.filter((t) => t.is_client_request),
    [initialTasks]
  );

  const taskStats = React.useMemo(() => {
    const pendingRequests = requestItems.length;
    let done = 0;
    let activeGuarantees = 0;
    let removed = 0;

    for (const t of workItems) {
      if (t.status === "completed") {
        done += 1;
        if (
          t.guarantee_expires_at &&
          new Date(t.guarantee_expires_at).getTime() > nowMs
        ) {
          activeGuarantees += 1;
        }
      } else if (t.status === "removed") {
        removed += 1;
      }
    }

    return { pendingRequests, done, activeGuarantees, removed };
  }, [workItems, requestItems, nowMs]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 text-xs text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All clients
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            {detail.project.brand_name}
          </h1>
          <p className="text-sm text-muted">
            Client: {detail.client.name}
            {detail.client.company ? ` (${detail.client.company})` : ""} · Plan:{" "}
            {detail.order.package_name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowPlanEditor((v) => !v)}
          >
            {showPlanEditor ? "Edit Plan" : "Edit Plan"}
          </Button>
          <select
            aria-label="Project status"
            defaultValue={detail.project.status}
            onChange={async (e) => {
              const res = await updateProjectStatusAction({
                projectId: detail.project.id,
                status: e.target.value,
              });
              setFeedback(
                res.ok
                  ? { type: "success", text: "Project status updated." }
                  : { type: "error", text: res.error.message }
              );
            }}
            className="h-9 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Progress Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Work Done
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#10b981]">
              {taskStats.done}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {taskStats.activeGuarantees} with active 7d timer
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Client Requests
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-foreground">
              {taskStats.pendingRequests}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Briefs, ideas &amp; PDFs sent
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Removed / Redo
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#ed774e]">
              {taskStats.removed}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              7-day guarantee check
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Plan Quota
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-foreground">
              {quotaSummary.posts_used}/{quotaSummary.post_quota} Posts ·{" "}
              {quotaSummary.comments_used}/{quotaSummary.comment_quota} Cmt
            </p>
            <p className="mt-1 text-xs text-muted">
              {detail.assignments.length} assigned accounts
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Plan Editor Modal */}
      <Modal
        open={showPlanEditor}
        onClose={() => setShowPlanEditor(false)}
        title="Campaign Plan"
        description="Change the client's plan or adjust their post/comment quotas. The client portal updates immediately."
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingPlan(true);
            setFeedback(null);
            const res = await updateProjectPlanAction({
              projectId: detail.project.id,
              packageId: planPackageId,
              postQuota: Number(planPostQuota),
              commentQuota: Number(planCommentQuota),
            });
            setSavingPlan(false);
            setFeedback(
              res.ok
                ? { type: "success", text: "Plan updated for this project." }
                : { type: "error", text: res.error.message }
            );
            if (res.ok) {
              setShowPlanEditor(false);
              router.refresh();
            }
          }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="plan-package">Plan</Label>
            <select
              id="plan-package"
              value={planPackageId}
              onChange={(e) => {
                const nextId = e.target.value;
                setPlanPackageId(nextId);
                const pkg = packages.find((p) => p.id === nextId);
                if (pkg) {
                  setPlanPostQuota(String(pkg.post_quota));
                  setPlanCommentQuota(String(pkg.comment_quota));
                }
              }}
              className="h-10 rounded-[var(--radius)] border border-border bg-background px-3 text-sm"
            >
              {packages.some((p) => p.id === planPackageId) ? null : (
                <option value={planPackageId}>
                  {detail.order.package_name} (current)
                </option>
              )}
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name} ({pkg.post_quota} posts, {pkg.comment_quota}{" "}
                  comments)
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="plan-posts">Post quota *</Label>
            <Input
              id="plan-posts"
              type="number"
              min={0}
              required
              value={planPostQuota}
              onChange={(e) => setPlanPostQuota(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="plan-comments">Comment quota *</Label>
            <Input
              id="plan-comments"
              type="number"
              min={0}
              required
              value={planCommentQuota}
              onChange={(e) => setPlanCommentQuota(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowPlanEditor(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingPlan}>
              {savingPlan ? "Saving..." : "Update plan"}
            </Button>
          </div>
        </form>
      </Modal>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
              : "rounded-[var(--radius)] border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Section Tabs */}
      <div className="grid grid-cols-2 gap-2 border-b border-border pb-3 sm:flex sm:flex-wrap">
        <Button
          size="sm"
          variant={tab === "work" ? "primary" : "outline"}
          onClick={() => setTab("work")}
        >
          <FileText className="mr-1.5 h-3.5 w-3.5" />
          Work Done ({workItems.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "requests" ? "primary" : "outline"}
          onClick={() => setTab("requests")}
        >
          Client Requests ({requestItems.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "accounts" ? "primary" : "outline"}
          onClick={() => setTab("accounts")}
        >
          <Users className="mr-1.5 h-3.5 w-3.5" />
          Assign Accounts ({detail.assignments.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "activity" ? "primary" : "outline"}
          onClick={() => setTab("activity")}
        >
          <Activity className="mr-1.5 h-3.5 w-3.5" />
          Account Activity ({initialActivities.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "overview" ? "primary" : "outline"}
          onClick={() => setTab("overview")}
        >
          Overview ({detail.assignments.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "notes" ? "primary" : "outline"}
          onClick={() => setTab("notes")}
        >
          Internal Notes ({detail.internalNotes.length})
        </Button>
      </div>

      {tab === "overview" ? (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Campaign Brief</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div>
                <p className="text-xs font-medium text-muted">Goals</p>
                <p>{detail.project.goals || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted">
                  Target Subreddits
                </p>
                <p>
                  {detail.project.target_subreddits.length > 0
                    ? detail.project.target_subreddits.join(", ")
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted">Keywords</p>
                <p>
                  {detail.project.keywords.length > 0
                    ? detail.project.keywords.join(", ")
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted">
                  Dos &amp; Don&apos;ts
                </p>
                <p className="whitespace-pre-wrap">
                  {detail.project.dos_and_donts || "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Assigned Accounts</CardTitle>
              <CardDescription>
                Assign Reddit accounts to this project. Clients see these
                assigned accounts and their statuses on their dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex gap-2">
                <select
                  aria-label="Select contributor to assign"
                  value={selectedContributorId}
                  onChange={(e) => setSelectedContributorId(e.target.value)}
                  className="h-10 flex-1 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                >
                  <option value="">Choose contributor...</option>
                  {detail.availableContributors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.reddit_username})
                    </option>
                  ))}
                </select>
                <Button
                  disabled={!selectedContributorId}
                  onClick={async () => {
                    const res = await assignContributorAction({
                      projectId: detail.project.id,
                      contributorId: selectedContributorId,
                    });
                    if (res.ok) {
                      setSelectedContributorId("");
                      setFeedback({
                        type: "success",
                        text: "Contributor assigned.",
                      });
                    } else {
                      setFeedback({ type: "error", text: res.error.message });
                    }
                  }}
                >
                  Assign
                </Button>
              </div>

              {detail.assignments.length === 0 ? (
                <p className="text-sm text-muted">
                  No contributors assigned yet.
                </p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {detail.assignments.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between py-2"
                    >
                      <div>
                        <span className="font-medium">
                          {a.contributor.name}
                        </span>{" "}
                        <span className="font-mono text-xs text-muted">
                          {a.contributor.reddit_username}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Unassign ${a.contributor.name}`}
                        onClick={async () => {
                          const res = await unassignContributorAction({
                            assignmentId: a.id,
                            projectId: detail.project.id,
                          });
                          setFeedback(
                            res.ok
                              ? {
                                  type: "success",
                                  text: "Contributor unassigned.",
                                }
                              : { type: "error", text: res.error.message }
                          );
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === "accounts" ? (
        <ProjectAccountAssigner
          projectId={detail.project.id}
          initialSelectedIds={detail.assignments.map((a) => a.contributor.id)}
          allAccounts={allAccounts}
          assignedElsewhereIds={assignedElsewhereIds}
          onSaved={() => router.refresh()}
        />
      ) : null}

      {tab === "activity" ? (
        <ProjectActivityTab
          projectId={detail.project.id}
          assignedAccounts={detail.assignments.map((a) => a.contributor)}
          initialActivities={initialActivities}
          onUpdated={() => router.refresh()}
        />
      ) : null}

      {tab === "work" ? (
        <ProjectTasksTab
          projectId={detail.project.id}
          initialTasks={workItems}
          assignedAccounts={detail.assignments.map((a) => a.contributor)}
          onUpdated={() => router.refresh()}
        />
      ) : null}

      {tab === "requests" ? (
        <ClientRequestsTab
          requests={requestItems}
          onUpdated={() => router.refresh()}
        />
      ) : null}

      {tab === "notes" ? (
        <Card>
          <CardHeader>
            <CardTitle>Internal Notes (Admin Only)</CardTitle>
            <CardDescription>
              Never visible to clients. Protected by Row Level Security.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <form action={noteAction} className="flex flex-col gap-2">
              <input type="hidden" name="projectId" value={detail.project.id} />
              {noteState && !noteState.ok ? (
                <p className="text-xs text-danger">{noteState.error.message}</p>
              ) : null}
              <textarea
                name="body"
                rows={3}
                required
                placeholder="Add internal agency note..."
                className="w-full rounded-[var(--radius)] border border-border bg-surface p-3 text-sm"
              />
              <div className="flex justify-end">
                <Button type="submit" disabled={isSavingNote}>
                  {isSavingNote ? "Saving..." : "Add note"}
                </Button>
              </div>
            </form>

            {detail.internalNotes.length === 0 ? (
              <p className="text-sm text-muted">No internal notes yet.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {detail.internalNotes.map((n) => (
                  <li key={n.id} className="py-3">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>{n.author_name}</span>
                      <span suppressHydrationWarning>
                        {new Date(n.created_at).toLocaleString("en-US")}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap">{n.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function ProjectAccountAssigner({
  projectId,
  initialSelectedIds,
  allAccounts,
  assignedElsewhereIds,
  onSaved,
}: {
  projectId: string;
  initialSelectedIds: string[];
  allAccounts: ProjectAccountOption[];
  assignedElsewhereIds: string[];
  onSaved: () => void;
}) {
  const [selectedIds, setSelectedIds] = React.useState<string[]>(initialSelectedIds);
  const [search, setSearch] = React.useState("");
  const [customCount, setCustomCount] = React.useState("10");
  const [lastClickedIdx, setLastClickedIdx] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [justSaved, setJustSaved] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const elsewhereSet = React.useMemo(
    () => new Set(assignedElsewhereIds),
    [assignedElsewhereIds]
  );

  const availableAccounts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return allAccounts.filter((acc) => {
      if (elsewhereSet.has(acc.id)) return false;
      if (!q) return true;
      return (
        acc.reddit_username.toLowerCase().includes(q) ||
        acc.name.toLowerCase().includes(q)
      );
    });
  }, [allAccounts, elsewhereSet, search]);

  const selectedSet = React.useMemo(() => new Set(selectedIds), [selectedIds]);

  function toggleAccount(id: string, idx: number, shiftKey: boolean) {
    if (shiftKey && lastClickedIdx !== null) {
      const start = Math.min(lastClickedIdx, idx);
      const end = Math.max(lastClickedIdx, idx);
      const rangeIds = availableAccounts.slice(start, end + 1).map((a) => a.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...rangeIds])));
    } else {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
    setLastClickedIdx(idx);
    setFeedback(null);
  }

  function selectTopN(n: number) {
    const topIds = availableAccounts.slice(0, Math.max(0, n)).map((a) => a.id);
    setSelectedIds(topIds);
    setFeedback(null);
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    const res = await setProjectAccountsAction({
      projectId,
      contributorIds: selectedIds,
    });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ ok: false, message: res.error.message });
      return;
    }
    setFeedback({
      ok: true,
      message: `Saved ${selectedIds.length} assigned account${selectedIds.length === 1 ? "" : "s"} to this client.`,
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
    onSaved();
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Assign Reddit Accounts</CardTitle>
          <CardDescription>
            Accounts assigned to another client are automatically excluded. Hold
            Shift and click to select a range.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              setFeedback(null);
              const res = await releaseUnusedAccountsAction(projectId);
              setSaving(false);
              if (!res.ok) {
                setFeedback({ ok: false, message: res.error.message });
                return;
              }
              setFeedback({
                ok: true,
                message:
                  res.data.releasedCount > 0
                    ? `Freed ${res.data.releasedCount} unused account${res.data.releasedCount === 1 ? "" : "s"}.`
                    : "All completed campaign accounts are already reconciled.",
              });
              onSaved();
            }}
          >
            Release Unused Accounts
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className={justSaved ? "bg-success hover:bg-success/90" : undefined}
          >
            {saving
              ? "Saving..."
              : justSaved
                ? `Saved ✓ (${selectedIds.length})`
                : `Save Assigned (${selectedIds.length})`}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {feedback ? (
          <div
            className={`rounded-[var(--radius)] border px-3.5 py-2.5 text-xs font-medium ${
              feedback.ok
                ? "border-success/40 bg-success/10 text-success"
                : "border-danger/40 bg-danger/10 text-danger"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search available accounts..."
              className="w-full rounded-[var(--radius)] border border-border bg-surface py-1.5 pr-3 pl-9 text-sm text-foreground"
            />
          </div>
          {[10, 25, 50, 100].map((n) => (
            <Button
              key={n}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => selectTopN(n)}
            >
              Top {n}
            </Button>
          ))}
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={500}
              value={customCount}
              onChange={(e) => setCustomCount(e.target.value)}
              className="w-16 rounded-[var(--radius)] border border-border bg-surface px-2 py-1 text-sm text-foreground"
              aria-label="Custom account count"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => selectTopN(Number(customCount) || 0)}
            >
              Select
            </Button>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setSelectedIds(availableAccounts.map((a) => a.id))
            }
          >
            All ({availableAccounts.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSelectedIds([])}
          >
            Clear
          </Button>
        </div>

        {availableAccounts.length === 0 ? (
          <p className="text-sm text-muted">
            No unassigned accounts match your filter.
          </p>
        ) : (
          <div className="grid max-h-[420px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {availableAccounts.map((acc, idx) => {
              const checked = selectedSet.has(acc.id);
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={(e) => toggleAccount(acc.id, idx, e.shiftKey)}
                  className={`flex items-center justify-between gap-2 rounded-[var(--radius)] border px-3 py-2 text-left text-xs transition-colors ${
                    checked
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono font-semibold text-foreground">
                      {acc.reddit_username}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted">
                      {acc.karma ?? 0} karma · {acc.account_age_years ?? 0}y ·{" "}
                      {acc.status}
                    </div>
                  </div>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? "border-primary bg-primary text-white"
                        : "border-border"
                    }`}
                  >
                    {checked ? <Check className="h-3 w-3" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ProjectActivityTab({
  projectId,
  assignedAccounts,
  initialActivities,
  onUpdated,
}: {
  projectId: string;
  assignedAccounts: ContributorRow[];
  initialActivities: (AccountActivityEntry & { reddit_username: string })[];
  onUpdated: () => void;
}) {
  const [contributorId, setContributorId] = React.useState(
    assignedAccounts[0]?.id ?? ""
  );
  const [activityType, setActivityType] = React.useState<"comment" | "post">(
    "comment"
  );
  const [subreddit, setSubreddit] = React.useState("");
  const [summary, setSummary] = React.useState("");
  const [liveUrl, setLiveUrl] = React.useState("");
  const [status, setStatus] = React.useState<
    "published" | "in_progress" | "removed"
  >("published");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const effectiveContributorId = contributorId || assignedAccounts[0]?.id || "";

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveContributorId) {
      setError("Assign at least one Reddit account to log activity.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await createAccountActivityAction({
      projectId,
      contributorId: effectiveContributorId,
      activityType,
      subreddit,
      summary,
      liveUrl: liveUrl.trim() || undefined,
      status,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error.message);
      return;
    }
    setSubreddit("");
    setSummary("");
    setLiveUrl("");
    onUpdated();
  }

  async function handleDelete(id: string) {
    await deleteAccountActivityAction(id);
    onUpdated();
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Log Account Activity</CardTitle>
          <CardDescription>
            Record where an assigned Reddit account posted or commented so the
            user can see live work on their Accounts page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 md:grid-cols-2">
            {error ? (
              <p className="text-xs text-danger md:col-span-2">{error}</p>
            ) : null}

            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted">Assigned Account</label>
              <select
                value={effectiveContributorId}
                onChange={(e) => setContributorId(e.target.value)}
                required
                className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
              >
                {assignedAccounts.length === 0 ? (
                  <option value="">No accounts assigned yet</option>
                ) : (
                  assignedAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.reddit_username} ({acc.karma ?? 0} karma)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-muted">Type</label>
                <select
                  value={activityType}
                  onChange={(e) =>
                    setActivityType(e.target.value as "comment" | "post")
                  }
                  className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
                >
                  <option value="comment">Comment</option>
                  <option value="post">Post</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-muted">Status</label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as "published" | "in_progress" | "removed"
                    )
                  }
                  className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
                >
                  <option value="published">Published</option>
                  <option value="in_progress">In Progress</option>
                  <option value="removed">Removed</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted">Subreddit</label>
              <input
                type="text"
                required
                value={subreddit}
                onChange={(e) => setSubreddit(e.target.value)}
                placeholder="r/SaaS"
                className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted">
                Live Reddit URL (optional)
              </label>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://www.reddit.com/r/..."
                className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div className="flex flex-col gap-1 md:col-span-2">
              <label className="text-xs text-muted">
                Comment / Post Summary
              </label>
              <textarea
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="What was posted or commented..."
                className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div className="flex justify-end md:col-span-2">
              <Button
                type="submit"
                disabled={submitting || assignedAccounts.length === 0}
              >
                {submitting ? "Logging..." : "Log Activity"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Logged Activity ({initialActivities.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {initialActivities.length === 0 ? (
            <p className="text-sm text-muted">No account activity logged yet.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {initialActivities.map((act) => (
                <li
                  key={act.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-foreground">
                        {act.reddit_username}
                      </span>
                      <Badge variant="neutral">{act.activity_type}</Badge>
                      <Badge variant="neutral">{act.subreddit}</Badge>
                      <Badge
                        variant={
                          act.status === "published"
                            ? "success"
                            : act.status === "removed"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {act.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-foreground">{act.summary}</p>
                    {act.live_url ? (
                      <a
                        href={act.live_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        View on Reddit
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(act.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ProjectTasksTab({
  projectId,
  initialTasks,
  assignedAccounts,
  onUpdated,
}: {
  projectId: string;
  initialTasks: ProjectTaskItem[];
  assignedAccounts: ContributorRow[];
  onUpdated: () => void;
}) {
  const [filter, setFilter] = React.useState<
    "all" | "today" | "pending" | "completed" | "removed"
  >("all");
  const [todayKey] = React.useState(() => new Date().toDateString());
  const [showAdd, setShowAdd] = React.useState(false);
  const [newType, setNewType] = React.useState<TaskType>("comment_idea");
  const [newTitle, setNewTitle] = React.useState("");
  const [newSubreddit, setNewSubreddit] = React.useState("");
  const [newContrib, setNewContrib] = React.useState("");
  const [newUrl, setNewUrl] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [addErr, setAddErr] = React.useState<string | null>(null);

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setAddErr(null);
    const res = await createAdminTaskAction({
      projectId,
      taskType: newType,
      title: newTitle,
      subreddit: newSubreddit.trim() || undefined,
      contributorId: newContrib || undefined,
      status: "completed",
      liveUrl: newUrl.trim() || undefined,
    });
    setAdding(false);
    if (!res.ok) {
      setAddErr(res.error.message);
      return;
    }
    setNewTitle("");
    setNewSubreddit("");
    setNewContrib("");
    setNewUrl("");
    setShowAdd(false);
    onUpdated();
  }

  const filteredTasks = React.useMemo(() => {
    if (filter === "all") return initialTasks;
    if (filter === "today") {
      return initialTasks.filter((t) => {
        if (t.status !== "completed") return false;
        const d = t.guarantee_started_at ?? t.updated_at;
        return new Date(d).toDateString() === todayKey;
      });
    }
    if (filter === "completed") {
      return initialTasks.filter((t) => t.status === "completed");
    }
    if (filter === "removed") {
      return initialTasks.filter((t) => t.status === "removed");
    }
    return initialTasks.filter(
      (t) =>
        t.status === "submitted" ||
        t.status === "in_progress" ||
        t.status === "needs_info"
    );
  }, [filter, initialTasks, todayKey]);

  const todayCount = initialTasks.filter((t) => {
    if (t.status !== "completed") return false;
    const d = t.guarantee_started_at ?? t.updated_at;
    return new Date(d).toDateString() === todayKey;
  }).length;
  const pendingCount = initialTasks.filter(
    (t) =>
      t.status === "submitted" ||
      t.status === "in_progress" ||
      t.status === "needs_info"
  ).length;
  const doneCount = initialTasks.filter((t) => t.status === "completed").length;
  const removedCount = initialTasks.filter((t) => t.status === "removed").length;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 border-b border-border/60 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Work Done ({initialTasks.length})</CardTitle>
            <CardDescription className="mt-1">
              Log posts or comments you published for this client. Marking Done
              starts the 7-day guarantee timer automatically.
            </CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            variant="primary"
            className="shrink-0"
            onClick={() => setShowAdd(true)}
          >
            + Log Work
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "all", label: `All (${initialTasks.length})` },
            { key: "today", label: `Done Today (${todayCount})` },
            { key: "pending", label: `To Do (${pendingCount})` },
            { key: "completed", label: `Done (${doneCount})` },
            { key: "removed", label: `Removed / Redo (${removedCount})` },
          ].map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  setFilter(
                    item.key as
                      | "all"
                      | "today"
                      | "pending"
                      | "completed"
                      | "removed"
                  )
                }
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-foreground text-background"
                    : "border border-border bg-background text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent>
        <Modal
          open={showAdd}
          onClose={() => setShowAdd(false)}
          title="Log Completed Work"
          description="Add a post or comment completed for this client and start its 7-day guarantee timer."
        >
          <form
            onSubmit={handleQuickAdd}
            className="grid gap-3 sm:grid-cols-2"
          >
            {addErr ? (
              <p className="text-xs text-danger sm:col-span-2">{addErr}</p>
            ) : null}
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as TaskType)}
              className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
            >
              <option value="comment_idea">Reddit Comment</option>
              <option value="post_idea">Reddit Post</option>
              <option value="general_task">General Task</option>
            </select>
            <select
              value={newContrib}
              onChange={(e) => setNewContrib(e.target.value)}
              className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
            >
              <option value="">Account used (optional)</option>
              {assignedAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.reddit_username}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="What was posted (e.g. Commented on SaaS thread)"
              className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground sm:col-span-2"
            />
            <input
              type="text"
              value={newSubreddit}
              onChange={(e) => setNewSubreddit(e.target.value)}
              placeholder="Subreddit (e.g. r/SaaS)"
              className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
            />
            <input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="Live Reddit URL (https://...)"
              className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
            />
            <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowAdd(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={adding}>
                {adding ? "Saving..." : "Save & Start 7d Timer"}
              </Button>
            </div>
          </form>
        </Modal>
        {filteredTasks.length === 0 ? (
          <p className="text-sm text-muted">
            No tasks match this filter yet.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredTasks.map((task) => (
              <AdminTaskRow
                key={task.id}
                task={task}
                assignedAccounts={assignedAccounts}
                onUpdated={onUpdated}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AdminTaskRow({
  task,
  assignedAccounts,
  onUpdated,
}: {
  task: ProjectTaskItem;
  assignedAccounts: ContributorRow[];
  onUpdated: () => void;
}) {
  const [status, setStatus] = React.useState<TaskStatus>(task.status);
  const [contributorId, setContributorId] = React.useState(
    task.contributor_id ?? ""
  );
  const [adminNote, setAdminNote] = React.useState(task.admin_note ?? "");
  const [liveUrl, setLiveUrl] = React.useState(task.live_url ?? "");
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(
    null
  );

  const usedAccount = assignedAccounts.find(
    (a) => a.id === (task.contributor_id ?? contributorId)
  );

  async function saveUpdate(nextStatus: TaskStatus) {
    setSaving(true);
    setMsg(null);
    const res = await updateAdminTaskProgressAction({
      taskId: task.id,
      status: nextStatus,
      contributorId: contributorId || undefined,
      adminNote: adminNote.trim() || undefined,
      liveUrl: liveUrl.trim() || undefined,
    });
    setSaving(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error.message });
      return;
    }
    setStatus(nextStatus);
    setMsg({
      ok: true,
      text:
        nextStatus === "completed"
          ? "Marked Done — 7-day guarantee timer active."
          : "Saved",
    });
    onUpdated();
  }

  return (
    <div className="rounded-[var(--radius)] border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="neutral">
              {task.task_type.replace("_", " ").toUpperCase()}
            </Badge>
            {task.subreddit ? (
              <Badge variant="neutral">{task.subreddit}</Badge>
            ) : null}
            {usedAccount ? (
              <Badge variant="primary">{usedAccount.reddit_username}</Badge>
            ) : null}
            {task.redo_count > 0 ? (
              <Badge variant="warning">Redo #{task.redo_count}</Badge>
            ) : null}
            <span className="text-muted" suppressHydrationWarning>
              {new Date(task.created_at).toLocaleDateString("en-US")}
            </span>
          </div>
          <h4 className="text-base font-semibold text-foreground">
            {task.title}
          </h4>
          {task.details ? (
            <p className="whitespace-pre-wrap text-xs leading-5 text-muted">
              {task.details}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <GuaranteeBadge
              status={task.status}
              guaranteeExpiresAt={task.guarantee_expires_at}
              removedWithinGuarantee={task.removed_within_guarantee}
              showDetail
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {task.live_url ? (
            <a
              href={task.live_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-[#10b981]/30 bg-[#10b981]/10 px-3 py-1.5 text-xs font-medium text-[#10b981] hover:opacity-90"
            >
              Live Link
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
          {task.attachment_url ? (
            <a
              href={task.attachment_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-border bg-background px-3 py-1.5 text-xs font-medium text-primary hover:border-primary/60"
            >
              <FileText className="h-3.5 w-3.5" />
              {task.attachment_name || "Download PDF"}
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void saveUpdate(status);
        }}
        className="mt-3 flex flex-col gap-2 border-t border-border pt-3"
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            aria-label="Account used"
            value={contributorId}
            onChange={(e) => setContributorId(e.target.value)}
            className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
          >
            <option value="">Account used (optional)</option>
            {assignedAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.reddit_username}
              </option>
            ))}
          </select>

          <input
            type="url"
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            placeholder="Live Reddit URL (https://www.reddit.com/r/...)"
            className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
          />
        </div>

        <div className="grid gap-2 sm:grid-cols-[175px_1fr_auto_auto]">
          <select
            aria-label="Task status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
          >
            <option value="submitted">Submitted</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Done (7d Guarantee)</option>
            <option value="removed">Removed (Redo if &lt;7d)</option>
            <option value="needs_info">Needs Info</option>
          </select>

          <input
            type="text"
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Progress note for client (optional)..."
            className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
          />

          <Button type="submit" size="sm" variant="outline" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>

          {task.status === "completed" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => void saveUpdate("removed")}
            >
              Mark Removed (Redo)
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => void saveUpdate("completed")}
            >
              {task.status === "removed"
                ? "Redo & Mark Done"
                : "Mark Done"}
            </Button>
          )}
        </div>
      </form>
      {msg ? (
        <p
          className={`mt-1.5 text-[11px] ${msg.ok ? "text-success" : "text-danger"}`}
        >
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}

function ClientRequestsTab({
  requests,
  onUpdated,
}: {
  requests: ProjectTaskItem[];
  onUpdated: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Client Requests &amp; Uploaded PDFs ({requests.length})</CardTitle>
        <CardDescription>
          Ideas, briefs, and PDFs submitted by the client. Completed posts/comments
          you publish are logged under the Work Done tab.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <p className="text-sm text-muted">
            No requests or PDFs uploaded by this client yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {requests.map((req) => (
              <ClientRequestRow key={req.id} req={req} onUpdated={onUpdated} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ClientRequestRow({
  req,
  onUpdated,
}: {
  req: ProjectTaskItem;
  onUpdated: () => void;
}) {
  const [status, setStatus] = React.useState<TaskStatus>(req.status);
  const [note, setNote] = React.useState(req.admin_note ?? "");
  const [saving, setSaving] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await updateAdminTaskProgressAction({
      taskId: req.id,
      status,
      adminNote: note.trim() || undefined,
    });
    setSaving(false);
    onUpdated();
  }

  return (
    <div className="rounded-[var(--radius)] border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="neutral">
              {req.task_type.replace("_", " ").toUpperCase()}
            </Badge>
            {req.subreddit ? (
              <Badge variant="neutral">{req.subreddit}</Badge>
            ) : null}
            <span className="text-muted" suppressHydrationWarning>
              {new Date(req.created_at).toLocaleDateString("en-US")}
            </span>
          </div>
          <h4 className="font-semibold text-foreground">{req.title}</h4>
          {req.details ? (
            <p className="whitespace-pre-wrap text-xs text-muted">
              {req.details}
            </p>
          ) : null}
        </div>

        {req.attachment_url ? (
          <a
            href={req.attachment_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-border bg-background px-3 py-1.5 text-xs font-medium text-primary hover:border-primary/60"
          >
            <FileText className="h-3.5 w-3.5" />
            {req.attachment_name || "Download PDF"}
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </div>

      <form
        onSubmit={handleSave}
        className="mt-3 grid gap-2 border-t border-border pt-3 sm:grid-cols-[150px_1fr_auto]"
      >
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as TaskStatus)}
          className="h-9 rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="submitted">Received</option>
          <option value="in_progress">In Review</option>
          <option value="completed">Handled</option>
          <option value="needs_info">Needs Info</option>
        </select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reply note to client (optional)..."
          className="h-9 rounded-[var(--radius)] border border-border bg-background px-3 text-xs text-foreground"
        />
        <Button type="submit" size="sm" variant="outline" disabled={saving}>
          {saving ? "Saving..." : "Update Request"}
        </Button>
      </form>
    </div>
  );
}
