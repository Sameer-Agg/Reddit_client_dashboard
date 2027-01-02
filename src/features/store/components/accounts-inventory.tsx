"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  TrendingUp,
  Users,
} from "lucide-react";
import { FaRedditAlien } from "react-icons/fa6";
import type { AnonymousAccountShowcaseItem } from "@/features/store/queries";
import type { ContributorStatus } from "@/types/database";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

const statusPillMap: Record<
  ContributorStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  active: {
    label: "Available",
    badgeClass: "border border-[#10b981]/30 bg-[#10b981]/10 text-[#34d399]",
    dotClass: "bg-[#10b981]",
  },
  in_use: {
    label: "Booked",
    badgeClass: "border border-[#f59e0b]/30 bg-[#f59e0b]/10 text-[#fbbf24]",
    dotClass: "bg-[#f59e0b]",
  },
  paused: {
    label: "Paused",
    badgeClass: "border border-[#3f3f46] bg-[#f4f4f5] text-[#a1a1aa]",
    dotClass: "bg-[#71717a]",
  },
  suspended: {
    label: "Unavailable",
    badgeClass: "border border-[#ef4444]/30 bg-[#ef4444]/10 text-[#f87171]",
    dotClass: "bg-[#b91c1c]",
  },
};

function getPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 3) return [1, 2, 3, 4, "...", total];
  if (current >= total - 2) {
    return [1, "...", total - 3, total - 2, total - 1, total];
  }
  return [1, "...", current - 1, current, current + 1, "...", total];
}

export function AccountsInventory({
  accounts,
}: {
  accounts: AnonymousAccountShowcaseItem[];
}) {
  const [page, setPage] = React.useState(1);
  const gridTopRef = React.useRef<HTMLDivElement>(null);

  const maxKarma = React.useMemo(
    () => Math.max(100, ...accounts.map((a) => a.karma ?? 0)),
    [accounts]
  );

  const totalPages = Math.max(1, Math.ceil(accounts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const visibleAccounts = accounts.slice(startIdx, startIdx + PAGE_SIZE);

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    gridTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (accounts.length === 0) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#27272a] bg-[#141416] p-8 text-center">
        <Users className="h-10 w-10 text-[#71717a]" aria-hidden="true" />
        <p className="text-base font-medium text-[#fafafa]">
          Accounts inventory is being updated
        </p>
        <p className="max-w-md text-sm text-[#a1a1aa]">
          More aged Reddit profiles are being added shortly.
        </p>
      </div>
    );
  }

  const pageNumbers = getPageNumbers(safePage, totalPages);

  return (
    <div ref={gridTopRef} className="space-y-10 scroll-mt-24">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visibleAccounts.map((acc) => {
          const pill = statusPillMap[acc.status];
          const isBooked = acc.status === "in_use";
          const karmaPct =
            acc.karma !== null
              ? Math.max(
                  12,
                  Math.min(100, Math.round((acc.karma / maxKarma) * 100))
                )
              : 40;

          return (
            <article
              key={acc.label}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#141416] p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#e9372f]/60 hover:shadow-lg hover:shadow-black/50",
                isBooked
                  ? "border-[#27272a] opacity-85 hover:opacity-100"
                  : "border-[#27272a]"
              )}
            >
              <div
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 h-[3px]",
                  isBooked
                    ? "bg-[#f59e0b]/40"
                    : "bg-[#e9372f]/70 opacity-60 transition-opacity group-hover:opacity-100"
                )}
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-xl border",
                      isBooked
                        ? "border-[#27272a] bg-[#18181b] text-[#71717a]"
                        : "border-[#e9372f]/25 bg-[#e9372f]/10 text-[#e9372f]"
                    )}
                  >
                    <FaRedditAlien className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-mono text-base font-bold tracking-tight text-[#fafafa]">
                      {acc.label}
                    </h2>
                    <p className="inline-flex items-center gap-1 font-mono text-[10px] text-[#71717a]">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      u/••••••
                    </p>
                  </div>
                </div>

                <span
                  role="status"
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold",
                    pill.badgeClass
                  )}
                >
                  <span
                    className={cn("h-1.5 w-1.5 rounded-full", pill.dotClass)}
                    aria-hidden="true"
                  />
                  {pill.label}
                </span>
              </div>

              <div className="mt-5 rounded-xl border border-[#27272a] bg-[#18181b] p-3.5">
                <div className="grid grid-cols-2 divide-x divide-[#27272a]">
                  <div className="pr-3">
                    <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                      <TrendingUp
                        className="h-3 w-3 text-[#34d399]"
                        aria-hidden="true"
                      />
                      Karma
                    </span>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#fafafa]">
                      {acc.karma !== null
                        ? acc.karma.toLocaleString("en-US")
                        : "Verified"}
                    </p>
                  </div>

                  <div className="pl-3">
                    <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                      <Clock
                        className="h-3 w-3 text-[#e9372f]"
                        aria-hidden="true"
                      />
                      Age
                    </span>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#fafafa]">
                      {acc.accountAgeYears !== null
                        ? `${acc.accountAgeYears}y`
                        : "Aged"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#27272a]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      isBooked ? "bg-[#f59e0b]" : "bg-[#e9372f]"
                    )}
                    style={{ width: `${karmaPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between pt-1 text-xs">
                <span className="font-mono text-[11px] text-[#71717a]">
                  {isBooked ? "In active campaign" : "Ready to use"}
                </span>
                <Link
                  href="/order"
                  className="inline-flex items-center gap-1 font-semibold text-[#a1a1aa] transition-colors group-hover:text-[#e9372f]"
                >
                  Order
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {totalPages > 1 ? (
        <div className="flex justify-center">
          <nav
            aria-label="Accounts pagination"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#27272a] bg-[#141416] p-1.5 shadow-sm"
          >
            <button
              type="button"
              onClick={() => goToPage(safePage - 1)}
              disabled={safePage <= 1}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#fafafa] transition-colors hover:bg-[#09090b] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>

            <div className="flex items-center gap-1">
              {pageNumbers.map((item, idx) =>
                item === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 font-mono text-xs text-[#71717a]"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => goToPage(item)}
                    aria-current={item === safePage ? "page" : undefined}
                    className={cn(
                      "inline-flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-full px-2 font-mono text-xs font-semibold transition-all",
                      item === safePage
                        ? "bg-[#e9372f] text-white shadow-sm shadow-[#e9372f]/30"
                        : "text-[#a1a1aa] hover:bg-[#09090b] hover:text-[#fafafa]"
                    )}
                  >
                    {item}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => goToPage(safePage + 1)}
              disabled={safePage >= totalPages}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#fafafa] transition-colors hover:bg-[#09090b] disabled:cursor-not-allowed disabled:opacity-35"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
