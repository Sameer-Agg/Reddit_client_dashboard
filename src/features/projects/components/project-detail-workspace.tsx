"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Columns3,
  ExternalLink,
  Plus,
  Table2,
  Trash2,
} from "lucide-react";
import {
  assignBrandAccountAction,
  assignContributorAction,
  createInternalNoteAction,
  unassignBrandAccountAction,
  unassignContributorAction,
  updateProjectStatusAction,
} from "@/features/projects/actions";
import { updateProjectPlanAction } from "@/features/packages/actions";
import {
  createDeliverableAction,
  transitionDeliverableStatusAction,
  updateDeliverableAction,
  updateDeliverablePublisherAction,
} from "@/features/deliverables/actions";
import { getNextStatuses } from "@/features/deliverables/status";
import type { ProjectDetailData } from "@/features/projects/queries";
import type { DeliverableWithPublisher } from "@/features/deliverables/queries";
import type { ChatMessageItem } from "@/features/chat/queries";
import { ProjectChat } from "@/features/chat/components/project-chat";
import type { DeliverableStatus, PackageRow } from "@/types/database";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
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

const deliverableStatusVariant: Record<DeliverableStatus, BadgeVariant> = {
  queued: "neutral",
  drafting: "primary",
  client_review: "warning",
  approved: "primary",
  published: "success",
  changes_requested: "danger",
  removed: "danger",
  cancelled: "neutral",
};

const kanbanColumns: { status: DeliverableStatus; label: string }[] = [
  { status: "queued", label: "Queued" },
  { status: "drafting", label: "Drafting" },
  { status: "client_review", label: "Client Review" },
  { status: "changes_requested", label: "Changes Requested" },
  { status: "approved", label: "Approved" },
  { status: "published", label: "Published" },
];

export function ProjectDetailWorkspace({
  detail,
  deliverables,
  initialMessages,
  packages,
  currentUser,
}: {
  detail: ProjectDetailData;
  deliverables: DeliverableWithPublisher[];
  initialMessages: ChatMessageItem[];
  packages: PackageRow[];
  currentUser: { id: string; name: string };
}) {
  const [tab, setTab] = React.useState<
    "overview" | "deliverables" | "chat" | "notes"
  >("deliverables");
  const [viewMode, setViewMode] = React.useState<"table" | "kanban">("table");
  const [showNewDeliverable, setShowNewDeliverable] = React.useState(false);
  const [publisherType, setPublisherType] = React.useState<
    "contributor" | "brand_account"
  >("contributor");
  const [editing, setEditing] =
    React.useState<DeliverableWithPublisher | null>(null);
  const [editSubreddit, setEditSubreddit] = React.useState("");
  const [editDueDate, setEditDueDate] = React.useState("");
  const [editDraft, setEditDraft] = React.useState("");
  const [editDisclosure, setEditDisclosure] = React.useState("");
  const [editLiveUrl, setEditLiveUrl] = React.useState("");
  const [selectedContributorId, setSelectedContributorId] = React.useState("");
  const [selectedBrandAccountId, setSelectedBrandAccountId] = React.useState("");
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
  const [editingPublisherId, setEditingPublisherId] = React.useState<
    string | null
  >(null);
  const [changePublisherType, setChangePublisherType] = React.useState<
    "contributor" | "brand_account"
  >("contributor");
  const [changePublisherId, setChangePublisherId] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [createDelivState, createDelivAction, isCreatingDeliv] =
    React.useActionState(
      async (
        prev: Awaited<ReturnType<typeof createDeliverableAction>> | null,
        fd: FormData
      ) => {
        const res = await createDeliverableAction(prev, fd);
        if (res.ok) {
          setFeedback({ type: "success", text: "Deliverable queued." });
          setShowNewDeliverable(false);
        }
        return res;
      },
      null
    );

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

  const openEditor = (d: DeliverableWithPublisher) => {
    setEditing(d);
    setEditSubreddit(d.subreddit);
    setEditDueDate(d.due_date ?? "");
    setEditDraft(d.draft ?? "");
    setEditDisclosure(d.disclosure_text ?? "");
    setEditLiveUrl(d.live_url ?? "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await updateDeliverableAction({
      deliverableId: editing.id,
      projectId: detail.project.id,
      subreddit: editSubreddit,
      dueDate: editDueDate,
      draft: editDraft,
      disclosureText: editDisclosure,
      liveUrl: editLiveUrl,
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error.message });
      return;
    }
    setFeedback({ type: "success", text: "Deliverable updated." });
    setEditing(null);
  };

  const { quotaSummary } = detail;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link
            href="/admin/projects"
            className="inline-flex items-center gap-1 text-xs text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All projects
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

        <div className="flex flex-wrap items-center gap-3">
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
            className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Plan Editor */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Campaign Plan</CardTitle>
            <CardDescription>
              Change the client&apos;s plan or adjust their post/comment quotas.
              The client portal updates immediately.
            </CardDescription>
          </div>
          <Badge variant="primary">{detail.order.package_name}</Badge>
        </CardHeader>
        <CardContent>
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
            }}
            className="grid gap-3 sm:grid-cols-4 sm:items-end"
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
                className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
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
            <div className="flex justify-end sm:col-span-4">
              <Button type="submit" disabled={savingPlan}>
                {savingPlan ? "Saving..." : "Update plan"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Quota Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Posts Quota</span>
              <span className="text-muted">
                {quotaSummary.posts_used} / {quotaSummary.post_quota} used (
                {quotaSummary.posts_published} published)
              </span>
            </div>
            <progress
              max={Math.max(1, quotaSummary.post_quota)}
              value={quotaSummary.posts_used}
              className="mt-2 h-2 w-full overflow-hidden rounded-[var(--radius)]"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Comments Quota</span>
              <span className="text-muted">
                {quotaSummary.comments_used} / {quotaSummary.comment_quota} used
                ({quotaSummary.comments_published} published)
              </span>
            </div>
            <progress
              max={Math.max(1, quotaSummary.comment_quota)}
              value={quotaSummary.comments_used}
              className="mt-2 h-2 w-full overflow-hidden rounded-[var(--radius)]"
            />
          </CardContent>
        </Card>
      </div>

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
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <Button
          size="sm"
          variant={tab === "deliverables" ? "primary" : "outline"}
          onClick={() => setTab("deliverables")}
        >
          Deliverables ({deliverables.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "overview" ? "primary" : "outline"}
          onClick={() => setTab("overview")}
        >
          Overview &amp; Assignments ({detail.assignments.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "chat" ? "primary" : "outline"}
          onClick={() => setTab("chat")}
        >
          Chat ({initialMessages.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "notes" ? "primary" : "outline"}
          onClick={() => setTab("notes")}
        >
          Internal Notes ({detail.internalNotes.length})
        </Button>
      </div>

      {tab === "deliverables" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={viewMode === "table" ? "primary" : "outline"}
                onClick={() => setViewMode("table")}
              >
                <Table2 className="h-4 w-4" aria-hidden="true" />
                Table
              </Button>
              <Button
                size="sm"
                variant={viewMode === "kanban" ? "primary" : "outline"}
                onClick={() => setViewMode("kanban")}
              >
                <Columns3 className="h-4 w-4" aria-hidden="true" />
                Kanban
              </Button>
            </div>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setShowNewDeliverable((v) => !v)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add deliverable
            </Button>
          </div>

          {showNewDeliverable ? (
            <Card>
              <CardHeader>
                <CardTitle>New Deliverable</CardTitle>
                <CardDescription>
                  Publishing is manual. Every published item requires explicit
                  disclosure text and a live Reddit URL.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  action={createDelivAction}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <input
                    type="hidden"
                    name="projectId"
                    value={detail.project.id}
                  />
                  {createDelivState && !createDelivState.ok ? (
                    <div
                      role="alert"
                      className="sm:col-span-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
                    >
                      {createDelivState.error.message}
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="deliv-type">Type *</Label>
                    <select
                      id="deliv-type"
                      name="type"
                      defaultValue="comment"
                      className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                    >
                      <option value="comment">Comment</option>
                      <option value="post">Post</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="deliv-subreddit">Subreddit *</Label>
                    <Input
                      id="deliv-subreddit"
                      name="subreddit"
                      required
                      placeholder="r/saas"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="deliv-pub-type">Publisher type *</Label>
                    <select
                      id="deliv-pub-type"
                      name="publisherType"
                      value={publisherType}
                      onChange={(e) =>
                        setPublisherType(
                          e.target.value as "contributor" | "brand_account"
                        )
                      }
                      className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                    >
                      <option value="contributor">Assigned Contributor</option>
                      <option value="brand_account">
                        Client Brand Account
                      </option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="deliv-pub-id">
                      {publisherType === "contributor"
                        ? "Contributor *"
                        : "Brand Account *"}
                    </Label>
                    <select
                      id="deliv-pub-id"
                      name="publisherId"
                      required
                      className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                    >
                      <option value="">Select...</option>
                      {publisherType === "contributor"
                        ? detail.assignments.map((a) => (
                            <option key={a.contributor.id} value={a.contributor.id}>
                              {a.contributor.name} ({a.contributor.reddit_username})
                            </option>
                          ))
                        : detail.assignedBrandAccounts.length > 0
                          ? detail.assignedBrandAccounts.map((ba) => (
                              <option
                                key={ba.brand_account_id}
                                value={ba.brand_account_id}
                              >
                                {ba.reddit_username}
                              </option>
                            ))
                          : detail.clientBrandAccounts.map((ba) => (
                              <option key={ba.id} value={ba.id}>
                                {ba.reddit_username}
                              </option>
                            ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="deliv-due">Due date</Label>
                    <Input id="deliv-due" name="dueDate" type="date" />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="deliv-disclosure">Disclosure text</Label>
                    <Input
                      id="deliv-disclosure"
                      name="disclosureText"
                      placeholder="Paid partnership with Acme"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="deliv-draft">Draft content</Label>
                    <textarea
                      id="deliv-draft"
                      name="draft"
                      rows={4}
                      className="w-full rounded-[var(--radius)] border border-border bg-surface p-3 text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowNewDeliverable(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isCreatingDeliv}>
                      {isCreatingDeliv ? "Creating..." : "Create deliverable"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {editing ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  Edit {editing.type} in {editing.subreddit}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleSaveEdit}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="edit-sub">Subreddit *</Label>
                    <Input
                      id="edit-sub"
                      value={editSubreddit}
                      onChange={(e) => setEditSubreddit(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="edit-due">Due date</Label>
                    <Input
                      id="edit-due"
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="edit-disclosure">
                      Disclosure text (required to publish)
                    </Label>
                    <Input
                      id="edit-disclosure"
                      value={editDisclosure}
                      onChange={(e) => setEditDisclosure(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="edit-live">
                      Live Reddit URL (required to publish)
                    </Label>
                    <Input
                      id="edit-live"
                      type="url"
                      value={editLiveUrl}
                      onChange={(e) => setEditLiveUrl(e.target.value)}
                      placeholder="https://www.reddit.com/r/..."
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="edit-draft">Draft</Label>
                    <textarea
                      id="edit-draft"
                      rows={5}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      className="w-full rounded-[var(--radius)] border border-border bg-surface p-3 text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setEditing(null)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">Save changes</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {deliverables.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted">
                No deliverables created yet for this project.
              </CardContent>
            </Card>
          ) : viewMode === "table" ? (
            <Card>
              <CardContent className="pt-6 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted">
                      <th className="py-3 pr-4 font-medium">Item</th>
                      <th className="py-3 pr-4 font-medium">Publisher</th>
                      <th className="py-3 pr-4 font-medium">Status</th>
                      <th className="py-3 pr-4 font-medium">Transition</th>
                      <th className="py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {deliverables.map((d) => {
                      const nextStatuses = getNextStatuses(d.status);
                      return (
                        <tr key={d.id}>
                          <td className="py-3 pr-4">
                            <div className="font-medium capitalize">
                              {d.type} · {d.subreddit}
                            </div>
                            {d.due_date ? (
                              <div className="text-xs text-muted">
                                Due {d.due_date}
                              </div>
                            ) : null}
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            <div>{d.publisher_label}</div>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingPublisherId === d.id) {
                                  setEditingPublisherId(null);
                                  return;
                                }
                                setEditingPublisherId(d.id);
                                setChangePublisherType(
                                  d.publisher_type === "brand_account"
                                    ? "brand_account"
                                    : "contributor"
                                );
                                setChangePublisherId(
                                  (d.publisher_type === "brand_account"
                                    ? d.brand_account_id
                                    : d.contributor_id) ?? ""
                                );
                              }}
                              className="mt-0.5 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                            >
                              {editingPublisherId === d.id
                                ? "Cancel"
                                : "Change account"}
                            </button>
                            {editingPublisherId === d.id ? (
                              <div className="mt-2 flex flex-col gap-1.5">
                                <select
                                  aria-label={`Publisher type for ${d.subreddit}`}
                                  value={changePublisherType}
                                  onChange={(e) => {
                                    setChangePublisherType(
                                      e.target.value as
                                        | "contributor"
                                        | "brand_account"
                                    );
                                    setChangePublisherId("");
                                  }}
                                  className="h-8 rounded-[var(--radius)] border border-border bg-surface px-2 text-xs"
                                >
                                  <option value="contributor">
                                    Assigned contributor
                                  </option>
                                  <option value="brand_account">
                                    Client Reddit account
                                  </option>
                                </select>
                                <select
                                  aria-label={`Publisher for ${d.subreddit}`}
                                  value={changePublisherId}
                                  onChange={(e) =>
                                    setChangePublisherId(e.target.value)
                                  }
                                  className="h-8 rounded-[var(--radius)] border border-border bg-surface px-2 text-xs"
                                >
                                  <option value="">Select...</option>
                                  {changePublisherType === "contributor"
                                    ? detail.assignments.map((a) => (
                                        <option
                                          key={a.contributor.id}
                                          value={a.contributor.id}
                                        >
                                          {a.contributor.name} (
                                          {a.contributor.reddit_username})
                                        </option>
                                      ))
                                    : detail.clientBrandAccounts.map((ba) => (
                                        <option key={ba.id} value={ba.id}>
                                          {ba.reddit_username}
                                        </option>
                                      ))}
                                </select>
                                <Button
                                  size="sm"
                                  disabled={!changePublisherId}
                                  onClick={async () => {
                                    const res =
                                      await updateDeliverablePublisherAction({
                                        deliverableId: d.id,
                                        projectId: detail.project.id,
                                        publisherType: changePublisherType,
                                        publisherId: changePublisherId,
                                      });
                                    setFeedback(
                                      res.ok
                                        ? {
                                            type: "success",
                                            text: "Account updated for this deliverable.",
                                          }
                                        : {
                                            type: "error",
                                            text: res.error.message,
                                          }
                                    );
                                    if (res.ok) setEditingPublisherId(null);
                                  }}
                                >
                                  Save account
                                </Button>
                              </div>
                            ) : null}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={deliverableStatusVariant[d.status]}>
                              {d.status.replace("_", " ")}
                            </Badge>
                          </td>
                          <td className="py-3 pr-4">
                            {nextStatuses.length > 0 ? (
                              <select
                                aria-label={`Transition status for ${d.subreddit}`}
                                value=""
                                onChange={async (e) => {
                                  if (!e.target.value) return;
                                  const res =
                                    await transitionDeliverableStatusAction({
                                      deliverableId: d.id,
                                      projectId: detail.project.id,
                                      toStatus: e.target.value,
                                    });
                                  setFeedback(
                                    res.ok
                                      ? {
                                          type: "success",
                                          text: `Moved to ${e.target.value.replace("_", " ")}.`,
                                        }
                                      : {
                                          type: "error",
                                          text: res.error.message,
                                        }
                                  );
                                }}
                                className="h-8 rounded-[var(--radius)] border border-border bg-surface px-2 text-xs"
                              >
                                <option value="">Move to...</option>
                                {nextStatuses.map((s) => (
                                  <option key={s} value={s}>
                                    {s.replace("_", " ")}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-xs text-muted">Terminal</span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditor(d)}
                              >
                                Edit
                              </Button>
                              {d.live_url ? (
                                <a
                                  href={d.live_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                >
                                  Live
                                  <ExternalLink
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                </a>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
              {kanbanColumns.map((col) => {
                const items = deliverables.filter(
                  (d) => d.status === col.status
                );
                return (
                  <Card key={col.status} className="flex flex-col">
                    <CardHeader className="p-3 pb-2">
                      <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted">
                        {col.label} ({items.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2 p-3 pt-0">
                      {items.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => openEditor(d)}
                          className="flex flex-col gap-1 rounded-[var(--radius)] border border-border bg-background p-2.5 text-left text-xs hover:border-primary cursor-pointer"
                        >
                          <span className="font-semibold capitalize">
                            {d.type} · {d.subreddit}
                          </span>
                          <span className="truncate text-muted">
                            {d.publisher_label}
                          </span>
                        </button>
                      ))}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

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
              <CardTitle>Assigned Reddit Accounts</CardTitle>
              <CardDescription>
                Official client Reddit accounts allowed to be used on this
                campaign. Assigned accounts appear in the client portal.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex gap-2">
                <select
                  aria-label="Select Reddit account to assign"
                  value={selectedBrandAccountId}
                  onChange={(e) => setSelectedBrandAccountId(e.target.value)}
                  className="h-10 flex-1 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                >
                  <option value="">Choose Reddit account...</option>
                  {detail.availableBrandAccounts.map((ba) => (
                    <option key={ba.id} value={ba.id}>
                      {ba.reddit_username}
                    </option>
                  ))}
                </select>
                <Button
                  disabled={!selectedBrandAccountId}
                  onClick={async () => {
                    const res = await assignBrandAccountAction({
                      projectId: detail.project.id,
                      brandAccountId: selectedBrandAccountId,
                    });
                    if (res.ok) {
                      setSelectedBrandAccountId("");
                      setFeedback({
                        type: "success",
                        text: "Reddit account assigned to the project.",
                      });
                    } else {
                      setFeedback({ type: "error", text: res.error.message });
                    }
                  }}
                >
                  Assign
                </Button>
              </div>

              {detail.assignedBrandAccounts.length === 0 ? (
                <p className="text-sm text-muted">
                  No Reddit accounts assigned yet. Add brand accounts in
                  Contributors &amp; Brand Accounts, then assign them here.
                </p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {detail.assignedBrandAccounts.map((ba) => (
                    <li
                      key={ba.id}
                      className="flex items-center justify-between py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs">
                          {ba.reddit_username}
                        </span>
                        <Badge
                          variant={
                            ba.status === "active"
                              ? "success"
                              : ba.status === "paused"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {ba.status}
                        </Badge>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Unassign ${ba.reddit_username}`}
                        onClick={async () => {
                          const res = await unassignBrandAccountAction({
                            projectId: detail.project.id,
                            brandAccountId: ba.brand_account_id,
                          });
                          setFeedback(
                            res.ok
                              ? {
                                  type: "success",
                                  text: "Reddit account unassigned.",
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

          <Card>
            <CardHeader>
              <CardTitle>Assigned Contributors</CardTitle>
              <CardDescription>
                Assign contributors before creating contributor deliverables.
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

      {tab === "chat" ? (
        <ProjectChat
          projectId={detail.project.id}
          currentUserId={currentUser.id}
          currentUserName={currentUser.name}
          currentUserRole="admin"
          initialMessages={initialMessages}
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
