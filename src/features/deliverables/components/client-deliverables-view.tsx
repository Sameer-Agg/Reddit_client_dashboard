"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ExternalLink, FileCheck2, MessageSquareWarning } from "lucide-react";
import { clientReviewDeliverableAction } from "@/features/deliverables/actions";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import type { ClientDeliverableItem } from "@/features/deliverables/queries";
import type { DeliverableStatus } from "@/types/database";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const statusVariant: Record<DeliverableStatus, BadgeVariant> = {
  queued: "neutral",
  drafting: "primary",
  client_review: "warning",
  approved: "primary",
  published: "success",
  changes_requested: "danger",
  removed: "danger",
  cancelled: "neutral",
};

export function ClientDeliverablesView({
  data,
  summary,
  initialType,
  initialStatus,
}: {
  data: {
    items: ClientDeliverableItem[];
    total: number;
    page: number;
    pageSize: number;
    error?: string;
  };
  summary: {
    total: number;
    published: number;
    awaitingReview: number;
    inProgress: number;
    notStarted: number;
  };
  initialType: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selected, setSelected] = React.useState<ClientDeliverableItem | null>(
    null
  );
  const [changeNote, setChangeNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const applyFilters = (nextType: string, nextStatus: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextType !== "all") params.set("type", nextType);
    else params.delete("type");
    if (nextStatus !== "all") params.set("status", nextStatus);
    else params.delete("status");
    params.set("page", "1");
    router.push(`/portal/deliverables?${params.toString()}`);
  };

  const handleReview = async (decision: "approved" | "changes_requested") => {
    if (!selected) return;
    setBusy(true);
    setFeedback(null);
    const res = await clientReviewDeliverableAction({
      deliverableId: selected.id,
      decision,
      note: changeNote,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error.message });
      return;
    }
    setFeedback({
      type: "success",
      text:
        decision === "approved"
          ? "Draft approved! The agency can now publish it."
          : "Change request sent to the agency.",
    });
    setSelected(null);
    setChangeNote("");
  };

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <RealtimeRefresh
        channelName="client-deliverables"
        tables="deliverables,deliverable_events,orders"
      />
      <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-gradient-to-br from-[#141416] via-[#18181b] to-[#141416] px-6 py-6 shadow-xl shadow-black/40 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ed774e]">
              Drafts &amp; Live Links
            </span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#fafafa] sm:text-3xl">
              Deliverables
            </h1>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              Review drafts, approve content or request changes, and inspect live
              Reddit links.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by type"
              value={initialType}
              onChange={(e) => applyFilters(e.target.value, initialStatus)}
              className="h-10 rounded-lg border border-[#27272a] bg-[#09090b] px-3 text-xs font-semibold text-[#fafafa] focus:border-[#e9372f] focus:outline-none"
            >
              <option value="all">All types</option>
              <option value="post">Posts</option>
              <option value="comment">Comments</option>
            </select>

            <select
              aria-label="Filter by status"
              value={initialStatus}
              onChange={(e) => applyFilters(initialType, e.target.value)}
              className="h-10 rounded-lg border border-[#27272a] bg-[#09090b] px-3 text-xs font-semibold text-[#fafafa] focus:border-[#e9372f] focus:outline-none"
            >
              <option value="all">All statuses</option>
              <option value="client_review">Awaiting Review</option>
              <option value="approved">Approved</option>
              <option value="published">Published</option>
              <option value="changes_requested">Changes Requested</option>
              <option value="drafting">Drafting</option>
              <option value="queued">Queued</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Published", value: summary.published, tone: "text-[#34d399]", dot: "bg-[#10b981]" },
          { label: "Awaiting review", value: summary.awaitingReview, tone: "text-[#fbbf24]", dot: "bg-[#f59e0b]" },
          { label: "In progress", value: summary.inProgress, tone: "text-[#e9372f]", dot: "bg-[#e9372f]" },
          { label: "Queued", value: summary.notStarted, tone: "text-[#a1a1aa]", dot: "bg-[#71717a]" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-[#27272a] bg-[#141416] p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#a1a1aa]">
                {s.label}
              </p>
              <span className={`h-2 w-2 rounded-full ${s.dot}`} />
            </div>
            <p className={`mt-2 font-mono text-3xl font-bold tabular-nums ${s.tone}`}>
              {s.value}
            </p>
          </div>
        ))}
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

      {selected ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="capitalize">
                  {selected.type} in {selected.subreddit}
                </CardTitle>
                <CardDescription>
                  {selected.project_brand_name} · {selected.publisher_label}
                </CardDescription>
              </div>
              <Badge variant={statusVariant[selected.status]}>
                {selected.status.replace("_", " ")}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="rounded-[var(--radius)] border border-border bg-background p-4">
              <p className="mb-1 text-xs font-medium text-muted">Draft</p>
              <p className="whitespace-pre-wrap text-sm">
                {selected.draft || "No draft text yet."}
              </p>
            </div>

            {selected.disclosure_text ? (
              <div className="rounded-[var(--radius)] border border-border bg-background p-4">
                <p className="mb-1 text-xs font-medium text-muted">
                  Brand Disclosure
                </p>
                <p className="text-sm">{selected.disclosure_text}</p>
              </div>
            ) : null}

            {selected.live_url ? (
              <div>
                <a
                  href={selected.live_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  View live on Reddit
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            ) : null}

            {selected.events.length > 0 ? (
              <div className="rounded-[var(--radius)] border border-border bg-background p-4">
                <p className="mb-2 text-xs font-medium text-muted">
                  Progress history
                </p>
                <ol className="flex flex-col gap-2">
                  {[...selected.events].reverse().map((ev) => (
                    <li
                      key={ev.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                    >
                      <span>
                        {ev.from_status ? (
                          <>
                            <span className="text-muted">
                              {ev.from_status.replace("_", " ")}
                            </span>{" "}
                            →{" "}
                          </>
                        ) : null}
                        <strong>{ev.to_status.replace("_", " ")}</strong>
                        {ev.note ? (
                          <span className="text-muted"> — {ev.note}</span>
                        ) : null}
                      </span>
                      <span className="text-muted">
                        {new Date(ev.created_at).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}

            {selected.status === "client_review" ? (
              <div className="flex flex-col gap-3 border-t border-border pt-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="review-note">
                    Feedback (required if requesting changes)
                  </Label>
                  <textarea
                    id="review-note"
                    rows={3}
                    value={changeNote}
                    onChange={(e) => setChangeNote(e.target.value)}
                    placeholder="Share edits or tone adjustments..."
                    className="w-full rounded-[var(--radius)] border border-border bg-surface p-3 text-sm"
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => setSelected(null)}
                    disabled={busy}
                  >
                    Close
                  </Button>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => handleReview("changes_requested")}
                  >
                    <MessageSquareWarning
                      className="h-4 w-4"
                      aria-hidden="true"
                    />
                    Request changes
                  </Button>
                  <Button
                    variant="primary"
                    disabled={busy}
                    onClick={() => handleReview("approved")}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Approve draft
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex justify-end">
                <Button variant="ghost" onClick={() => setSelected(null)}>
                  Close
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-6">
          {data.error ? (
            <div
              role="alert"
              className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
            >
              {data.error}
            </div>
          ) : data.items.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <FileCheck2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-base font-medium">No deliverables found</p>
              <p className="max-w-md text-sm text-muted">
                Adjust your filters or check back once drafts are ready for
                review.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th className="py-3 pr-4 font-medium">Deliverable</th>
                    <th className="py-3 pr-4 font-medium">Publisher</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Live Link</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium capitalize">
                          {item.type} · {item.subreddit}
                        </div>
                        <div className="text-xs text-muted">
                          {item.project_brand_name}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted">
                        {item.publisher_label}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusVariant[item.status]}>
                          {item.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        {item.live_url ? (
                          <a
                            href={item.live_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            Reddit
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant={
                            item.status === "client_review"
                              ? "primary"
                              : "outline"
                          }
                          onClick={() => {
                            setSelected(item);
                            setChangeNote("");
                          }}
                        >
                          {item.status === "client_review" ? "Review" : "View"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
              <span>
                Page {data.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={data.page <= 1}
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString());
                    params.set("page", String(data.page - 1));
                    router.push(`/portal/deliverables?${params.toString()}`);
                  }}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={data.page >= totalPages}
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString());
                    params.set("page", String(data.page + 1));
                    router.push(`/portal/deliverables?${params.toString()}`);
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
