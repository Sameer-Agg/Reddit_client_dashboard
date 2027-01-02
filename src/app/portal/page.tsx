import Link from "next/link";
import {
  ArrowRight,
  FileText,
  FolderKanban,
  KeyRound,
  MessageSquare,
  Shield,
} from "lucide-react";
import { UploadTaskModalButton } from "@/features/tasks/components/upload-task-modal";
import { requireRole } from "@/features/auth/session";
import { getClientDashboardData } from "@/features/deliverables/queries";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Badge } from "@/components/ui/badge";
import type { ProgressStats } from "@/features/deliverables/progress";

function ProgressBlock({
  label,
  stats,
}: {
  label: string;
  stats: ProgressStats;
}) {
  const pct =
    stats.quota > 0
      ? Math.min(100, Math.round((stats.published / stats.quota) * 100))
      : 0;

  return (
    <div className="rounded-xl border border-[#27272a] bg-[#09090b]/90 p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-[#fafafa]">{label}</span>
        <span className="font-mono text-xs text-[#a1a1aa]">
          <strong className="text-[#fafafa]">{stats.published}</strong> of{" "}
          {stats.quota} published ({pct}%)
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#27272a]">
        <div
          className="kl-gradient-bg h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-[11px] text-[#a1a1aa] sm:grid-cols-3">
        <div className="rounded-lg border border-[#27272a] bg-[#141416] px-2.5 py-2">
          <span className="block text-sm font-bold text-[#fafafa]">
            {stats.inProgress}
          </span>
          <span>in progress</span>
        </div>
        <div className="rounded-lg border border-[#27272a] bg-[#141416] px-2.5 py-2">
          <span className="block text-sm font-bold text-[#ed774e]">
            {stats.inReview}
          </span>
          <span>in review</span>
        </div>
        <div className="rounded-lg border border-[#27272a] bg-[#141416] px-2.5 py-2">
          <span className="block text-sm font-bold text-[#e2ba8e]">
            {stats.remaining}
          </span>
          <span>left in plan</span>
        </div>
      </div>
    </div>
  );
}

export default async function ClientPortalPage() {
  const { userId, profile } = await requireRole("client");
  const dashboard = await getClientDashboardData(userId);

  const totalPostsPublished = dashboard.projects.reduce(
    (s, p) => s + p.progress.posts.published,
    0
  );
  const totalPostsQuota = dashboard.projects.reduce(
    (s, p) => s + p.progress.posts.quota,
    0
  );
  const totalCommentsPublished = dashboard.projects.reduce(
    (s, p) => s + p.progress.comments.published,
    0
  );
  const totalCommentsQuota = dashboard.projects.reduce(
    (s, p) => s + p.progress.comments.quota,
    0
  );
  const totalAssignedAccounts = dashboard.projects.reduce(
    (s, p) => s + p.brandAccounts.length,
    0
  );

  const postsPct =
    totalPostsQuota > 0
      ? Math.min(100, Math.round((totalPostsPublished / totalPostsQuota) * 100))
      : 0;
  const commentsPct =
    totalCommentsQuota > 0
      ? Math.min(
          100,
          Math.round((totalCommentsPublished / totalCommentsQuota) * 100)
        )
      : 0;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <RealtimeRefresh
        channelName={`client-portal:${userId}`}
        tables="deliverables,deliverable_events,orders,project_brand_accounts,assignments"
      />

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-gradient-to-br from-[#141416] via-[#18181b] to-[#141416] px-6 py-7 shadow-2xl shadow-black/50 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#e9372f]/14 blur-3xl" />

        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e9372f]/30 bg-[#e9372f]/10 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ed774e]">
              Campaign Workspace
            </span>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#fafafa] sm:text-3xl">
              Welcome back, {profile.name}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-[#a1a1aa]">
              Track your campaign progress, assigned aged Reddit accounts, and
              live deliverables.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/portal/profile"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#3f3f46] bg-[#09090b] px-4 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#e2ba8e]" aria-hidden="true" />
              Reset Password
            </Link>
            <UploadTaskModalButton
              projects={dashboard.projects.map((p) => ({
                id: p.projectId,
                brand_name: p.brandName,
              }))}
            />
            <Link
              href="/portal/tasks"
              className="kl-gradient-bg inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold text-white shadow-md shadow-[#e9372f]/20 transition-opacity hover:opacity-95"
            >
              Progress
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Bento Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
            <span className="font-mono uppercase tracking-wider">
              Active Campaigns
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-[#e9372f]/25 bg-[#e9372f]/10 text-[#e9372f]">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#fafafa]">
            {dashboard.projects.length}
          </p>
          <p className="mt-2 text-xs text-[#71717a]">
            {totalAssignedAccounts} Reddit account
            {totalAssignedAccounts === 1 ? "" : "s"} assigned
          </p>
        </div>

        <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
            <span className="font-mono uppercase tracking-wider">
              Posts Published
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-[#ed774e]/25 bg-[#ed774e]/10 text-[#ed774e]">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#fafafa]">
            {totalPostsPublished}
            <span className="text-base font-normal text-[#71717a]">
              {" "}
              / {totalPostsQuota}
            </span>
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#27272a]">
            <div
              className="h-full rounded-full bg-[#e9372f]"
              style={{ width: `${postsPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
            <span className="font-mono uppercase tracking-wider">
              Comments Published
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-[#e2ba8e]/25 bg-[#e2ba8e]/10 text-[#e2ba8e]">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#fafafa]">
            {totalCommentsPublished}
            <span className="text-base font-normal text-[#71717a]">
              {" "}
              / {totalCommentsQuota}
            </span>
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#27272a]">
            <div
              className="h-full rounded-full bg-[#ed774e]"
              style={{ width: `${commentsPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main 12-Col Bento: Campaigns (8 cols) + Activity Timeline (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          {dashboard.projects.length === 0 ? (
            <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-8 text-center">
              <p className="text-base font-semibold text-[#fafafa]">
                No Active Campaigns Yet
              </p>
              <p className="mt-1 text-sm text-[#a1a1aa]">
                Once your order is confirmed, your progress and assigned Reddit
                accounts will appear here.
              </p>
            </div>
          ) : (
            dashboard.projects.map((proj) => (
              <div
                key={proj.projectId}
                className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-[#141416] p-6 shadow-sm"
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f]/70 via-[#ed774e]/40 to-transparent" />
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#27272a] pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#fafafa]">
                      {proj.brandName}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#a1a1aa]">
                      Plan:{" "}
                      <strong className="text-[#fafafa]">
                        {proj.packageName}
                      </strong>
                    </p>
                  </div>
                  <Badge variant="primary">{proj.status}</Badge>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <ProgressBlock label="Posts" stats={proj.progress.posts} />
                  <ProgressBlock
                    label="Comments"
                    stats={proj.progress.comments}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272a] bg-[#09090b] px-4 py-3">
                  <span className="inline-flex items-center gap-2 font-mono text-xs text-[#a1a1aa]">
                    <Shield
                      className="h-4 w-4 text-[#e9372f]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-[#fafafa]">
                        {proj.brandAccounts.length}
                      </strong>{" "}
                      Reddit account
                      {proj.brandAccounts.length === 1 ? "" : "s"} assigned to
                      this campaign
                    </span>
                  </span>
                  <Link
                    href="/portal/accounts"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ed774e] hover:underline"
                  >
                    View Accounts &amp; Activity
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right 4-Col Recent Activity Timeline */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-6">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#fafafa]">
                  Recent Activity
                </h2>
                <p className="text-xs text-[#a1a1aa]">Live campaign updates</p>
              </div>
              <Link
                href="/portal/deliverables"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#ed774e] hover:underline"
              >
                All
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            {dashboard.recentEvents.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#71717a]">
                No activity recorded yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {dashboard.recentEvents.map((ev) => (
                  <li key={ev.id} className="relative flex gap-3 pl-4">
                    <span className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-[#e9372f]" />
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="text-[#fafafa]">
                        <strong>{ev.brand_name}</strong>{" "}
                        <span className="text-[#a1a1aa]">({ev.subreddit})</span>{" "}
                        →{" "}
                        <span className="font-mono text-[#ed774e]">
                          {ev.to_status.replace("_", " ")}
                        </span>
                      </p>
                      <p
                        suppressHydrationWarning
                        className="mt-1 font-mono text-[10px] text-[#71717a]"
                      >
                        {new Date(ev.created_at).toLocaleString("en-US")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
