"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MessageSquare,
  Search,
  Shield,
  TrendingUp,
} from "lucide-react";
import { FaRedditAlien } from "react-icons/fa6";
import { Badge } from "@/components/ui/badge";
import type { ClientAssignedAccountItem } from "@/features/accounts/queries";
import type { ContributorStatus } from "@/types/database";

const PAGE_SIZE = 9;

const accountStatusMap: Record<
  ContributorStatus,
  { label: string; variant: "success" | "primary" | "warning" | "danger"; dot: string }
> = {
  active: { label: "Active", variant: "success", dot: "bg-[#10b981]" },
  in_use: { label: "In Use", variant: "primary", dot: "bg-[#ed774e]" },
  paused: { label: "Paused", variant: "warning", dot: "bg-[#f59e0b]" },
  suspended: { label: "Suspended", variant: "danger", dot: "bg-[#ef4444]" },
};

const activityStatusMap: Record<
  "published" | "in_progress" | "removed",
  { label: string; variant: "success" | "warning" | "danger" }
> = {
  published: { label: "Published", variant: "success" },
  in_progress: { label: "In Progress", variant: "warning" },
  removed: { label: "Removed", variant: "danger" },
};

export function ClientAccountsGrid({
  accounts,
}: {
  accounts: ClientAssignedAccountItem[];
}) {
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "with_activity">("all");
  const [page, setPage] = React.useState(1);
  const [expandedCards, setExpandedCards] = React.useState<Record<string, boolean>>({});

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (filter === "with_activity" && acc.activities.length === 0) {
        return false;
      }
      if (!q) return true;
      if (acc.reddit_username.toLowerCase().includes(q)) return true;
      return acc.activities.some(
        (act) =>
          act.subreddit.toLowerCase().includes(q) ||
          act.summary.toLowerCase().includes(q)
      );
    });
  }, [accounts, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  if (accounts.length === 0) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#27272a] bg-[#141416] p-8 text-center">
        <Shield className="h-10 w-10 text-[#71717a]" aria-hidden="true" />
        <p className="text-base font-semibold text-[#fafafa]">
          No Reddit accounts assigned yet
        </p>
        <p className="max-w-md text-sm text-[#a1a1aa]">
          Once our team assigns aged Reddit accounts to your campaign, they will
          appear here along with their status and activity log.
        </p>
        <Link
          href="/portal"
          className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3f3f46] bg-[#09090b] px-4 text-xs font-semibold text-[#fafafa] hover:border-[#e9372f]"
        >
          Back to Dashboard
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#27272a] bg-[#141416] px-4 py-3">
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
            placeholder="Search username, subreddit, or activity..."
            className="h-9 w-full rounded-lg border border-[#27272a] bg-[#09090b] pr-3 pl-9 text-xs text-[#fafafa] placeholder:text-[#71717a] focus:border-[#e9372f] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setPage(1);
            }}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === "all"
                ? "bg-[#e9372f] text-white"
                : "border border-[#27272a] bg-[#09090b] text-[#a1a1aa] hover:text-[#fafafa]"
            }`}
          >
            All ({accounts.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter("with_activity");
              setPage(1);
            }}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === "with_activity"
                ? "bg-[#e9372f] text-white"
                : "border border-[#27272a] bg-[#09090b] text-[#a1a1aa] hover:text-[#fafafa]"
            }`}
          >
            With Activity ({accounts.filter((a) => a.activities.length > 0).length})
          </button>
        </div>
      </div>

      {pageItems.length === 0 ? (
        <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-8 text-center text-sm text-[#a1a1aa]">
          No assigned accounts match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((acc) => {
            const key = `${acc.project_id}:${acc.id}`;
            const st = accountStatusMap[acc.status];
            const isExpanded = Boolean(expandedCards[key]);
            const visibleActivities = isExpanded
              ? acc.activities
              : acc.activities.slice(0, 2);

            return (
              <div
                key={key}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#27272a] bg-[#141416] shadow-sm transition-colors hover:border-[#e9372f]/40"
              >
                {/* Compact Header */}
                <div className="flex items-start justify-between gap-2 border-b border-[#27272a] bg-[#18181b]/60 px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#e9372f]/30 bg-[#e9372f]/10 text-[#e9372f]">
                      <FaRedditAlien className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-mono text-sm font-bold text-[#fafafa]">
                        {acc.reddit_username}
                      </h2>
                      <p className="truncate text-[11px] text-[#71717a]">
                        {acc.project_name}
                      </p>
                    </div>
                  </div>
                  <Badge variant={st.variant}>
                    <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                    {st.label}
                  </Badge>
                </div>

                {/* Stats Strip */}
                <div className="flex items-center gap-2 border-b border-[#27272a]/70 px-4 py-2 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#27272a] bg-[#09090b] px-2 py-0.5 text-[#fafafa]">
                    <TrendingUp
                      className="h-3 w-3 text-[#10b981]"
                      aria-hidden="true"
                    />
                    {acc.karma !== null
                      ? `${acc.karma.toLocaleString("en-US")} karma`
                      : "Verified"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#27272a] bg-[#09090b] px-2 py-0.5 text-[#fafafa]">
                    <Clock
                      className="h-3 w-3 text-[#ed774e]"
                      aria-hidden="true"
                    />
                    {acc.account_age_years !== null
                      ? `${acc.account_age_years}y`
                      : "Aged"}
                  </span>
                  <span className="ml-auto text-[10px] text-[#71717a]">
                    {acc.activities.length} log
                    {acc.activities.length === 1 ? "" : "s"}
                  </span>
                </div>

                {/* Compact Activity List */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  {acc.activities.length === 0 ? (
                    <div className="rounded-xl border border-[#27272a] bg-[#09090b] px-3 py-4 text-center text-[11px] text-[#71717a]">
                      No posts or comments logged yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {visibleActivities.map((act) => {
                        const actSt = activityStatusMap[act.status];
                        return (
                          <div
                            key={act.id}
                            className="rounded-xl border border-[#27272a] bg-[#09090b] p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded border border-[#27272a] bg-[#141416] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#ed774e]">
                                  <MessageSquare
                                    className="h-2.5 w-2.5"
                                    aria-hidden="true"
                                  />
                                  {act.activity_type}
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-[#fafafa]">
                                  {act.subreddit}
                                </span>
                              </div>
                              <Badge variant={actSt.variant}>
                                {actSt.label}
                              </Badge>
                            </div>

                            <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-[#d4d4d8]">
                              {act.summary}
                            </p>

                            <div className="mt-2 flex items-center justify-between text-[10px]">
                              {act.live_url ? (
                                <a
                                  href={act.live_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#e9372f] hover:underline"
                                >
                                  View live
                                  <ExternalLink
                                    className="h-2.5 w-2.5"
                                    aria-hidden="true"
                                  />
                                </a>
                              ) : (
                                <span className="text-[#71717a]">Pending URL</span>
                              )}
                              <span
                                suppressHydrationWarning
                                className="font-mono text-[#71717a]"
                              >
                                {new Date(act.created_at).toLocaleDateString(
                                  "en-US"
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      {acc.activities.length > 2 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCards((prev) => ({
                              ...prev,
                              [key]: !isExpanded,
                            }))
                          }
                          className="w-full cursor-pointer rounded-lg border border-[#27272a] bg-[#09090b] py-1.5 text-[11px] font-semibold text-[#a1a1aa] hover:border-[#e9372f]/50 hover:text-[#fafafa]"
                        >
                          {isExpanded
                            ? "Show less"
                            : `Show all (${acc.activities.length})`}
                        </button>
                      ) : null}
                    </div>
                  )}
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
            {filtered.length} accounts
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
    </div>
  );
}
