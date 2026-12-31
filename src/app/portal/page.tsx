import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Shield } from "lucide-react";
import { requireRole } from "@/features/auth/session";
import { getClientDashboardData } from "@/features/deliverables/queries";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ProgressStats } from "@/features/deliverables/progress";

function ProgressBlock({
  label,
  stats,
}: {
  label: string;
  stats: ProgressStats;
}) {
  return (
    <div className="rounded-[var(--radius)] border border-border bg-background p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted">
          {stats.published} of {stats.quota} published
        </span>
      </div>
      <progress
        max={Math.max(1, stats.quota)}
        value={stats.published}
        aria-label={`Published ${label.toLowerCase()} progress`}
        className="mt-2 h-2 w-full overflow-hidden rounded-[var(--radius)]"
      />
      <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-muted">
        <span>
          <strong className="text-foreground">{stats.inProgress}</strong> in
          progress
        </span>
        <span>
          <strong className="text-foreground">{stats.inReview}</strong> awaiting
          review
        </span>
        <span>
          <strong className="text-foreground">{stats.remaining}</strong> left
          in plan
        </span>
      </div>
    </div>
  );
}



export default async function ClientPortalPage() {
  const { userId, profile } = await requireRole("client");
  const dashboard = await getClientDashboardData(userId);

  return (
    <div className="flex w-full flex-col gap-6">
      <RealtimeRefresh
        channelName={`client-portal:${userId}`}
        tables="deliverables,deliverable_events,orders,project_brand_accounts"
      />
      <div className="relative overflow-hidden rounded-3xl bg-[#477699] px-6 py-7 text-white shadow-[0_24px_55px_-38px_rgba(29,62,85,.8)] sm:px-8 sm:py-8">
        <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-16 h-44 w-44 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/65">Client workspace</p>
            <h1 className="text-3xl font-semibold tracking-[-0.05em] sm:text-4xl">Welcome back, {profile.name}</h1>
            <p className="mt-2 max-w-xl text-sm text-white/75 sm:text-base">Your campaign progress, feedback, and live work are all here.</p>
          </div>
          {dashboard.awaitingReviewCount > 0 ? (
            <Link href="/portal/deliverables?status=client_review" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#ef8b64] px-4 text-sm font-semibold text-[#19364b] shadow-sm transition-transform hover:-translate-y-0.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Review {dashboard.awaitingReviewCount} item{dashboard.awaitingReviewCount === 1 ? "" : "s"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <Link href="/portal/deliverables" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10">Explore deliverables <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          )}
        </div>
      </div>

      {dashboard.projects.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No Active Projects Yet</CardTitle>
            <CardDescription>
              Once your agency administrator sets up your order, your package
              progress and deliverables will appear here.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-6">
          {dashboard.projects.map((proj) => (
            <Card key={proj.projectId}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>{proj.brandName}</CardTitle>
                  <CardDescription>
                    Plan: <strong>{proj.packageName}</strong>
                  </CardDescription>
                </div>
                <Badge variant="primary">{proj.status}</Badge>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <ProgressBlock label="Posts" stats={proj.progress.posts} />
                <ProgressBlock label="Comments" stats={proj.progress.comments} />
              </CardContent>
              {proj.brandAccounts.length > 0 ? (
                <CardContent className="pt-0">
                  <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius)] border border-border bg-background px-4 py-3 text-sm">
                    <Shield
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    <span className="font-medium">Assigned Reddit accounts:</span>
                    {proj.brandAccounts.map((ba) => (
                      <Badge
                        key={ba.id}
                        variant={ba.status === "active" ? "success" : "warning"}
                      >
                        {ba.reddit_username}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest deliverable updates across your projects.
            </CardDescription>
          </div>
          <Link
            href="/portal/deliverables"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View all deliverables
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {dashboard.recentEvents.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No activity recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {dashboard.recentEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>{ev.brand_name}</strong> ({ev.subreddit}) moved to{" "}
                      <Badge variant="neutral">
                        {ev.to_status.replace("_", " ")}
                      </Badge>
                    </span>
                  </div>
                  <span className="text-xs text-muted">
                    {new Date(ev.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
