"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ListChecks,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import type { AdminOrderBoardItem } from "@/features/projects/queries";
import type { ProjectTaskItem } from "@/features/tasks/queries";
import type { AccountActivityEntry } from "@/features/accounts/queries";
import { Badge } from "@/components/ui/badge";

export function AdminOrdersBoard({
  initialOrders,
  initialTasks = [],
  initialActivities = [],
}: {
  initialOrders: AdminOrderBoardItem[];
  accounts?: unknown[];
  initialTasks?: ProjectTaskItem[];
  initialActivities?: (AccountActivityEntry & { reddit_username: string })[];
}) {
  const [orderSearch, setOrderSearch] = React.useState("");

  const taskCountByProject = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const t of initialTasks) {
      map.set(t.project_id, (map.get(t.project_id) ?? 0) + 1);
    }
    return map;
  }, [initialTasks]);

  const activityCountByProject = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const a of initialActivities) {
      map.set(a.project_id, (map.get(a.project_id) ?? 0) + 1);
    }
    return map;
  }, [initialActivities]);

  const filteredOrders = React.useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return initialOrders;
    return initialOrders.filter((o) => {
      const target = [
        o.client.username,
        o.client.name,
        o.client.telegramHandle,
        o.order.packageName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return target.includes(q);
    });
  }, [initialOrders, orderSearch]);

  if (initialOrders.length === 0) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#27272a] bg-[#141416] p-8 text-center">
        <Users className="h-10 w-10 text-[#71717a]" aria-hidden="true" />
        <p className="text-base font-semibold text-[#fafafa]">
          No client orders yet
        </p>
        <p className="max-w-md text-sm text-[#a1a1aa]">
          Orders placed on <code>/order</code> or added in{" "}
          <Link href="/admin/clients" className="text-[#ed774e] hover:underline">
            Clients
          </Link>{" "}
          will appear here as clickable cards.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272a] bg-[#141416] px-4 py-3">
        <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
          <input
            type="search"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Search clients by username, plan, or Telegram..."
            className="h-9 w-full rounded-lg border border-[#27272a] bg-[#09090b] pl-9 pr-3 text-xs text-[#fafafa] placeholder:text-[#71717a] focus:border-[#e9372f] focus:outline-none"
          />
        </div>
        <span className="font-mono text-xs text-[#71717a]">
          {filteredOrders.length} client{filteredOrders.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredOrders.map((item) => {
          const tasksCount = taskCountByProject.get(item.projectId) ?? 0;
          const actCount = activityCountByProject.get(item.projectId) ?? 0;

          return (
            <Link
              key={item.projectId}
              href={`/admin/projects/${item.projectId}`}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#27272a] bg-[#141416] p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e9372f]/70 hover:shadow-xl hover:shadow-black/50"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f]/70 via-[#ed774e]/40 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />

              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold tracking-tight text-[#fafafa] group-hover:text-[#ed774e]">
                      {item.client.username || item.client.name}
                    </h2>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-[#71717a]">
                      {item.order.packageName}
                      {item.client.telegramHandle
                        ? ` · ${item.client.telegramHandle}`
                        : ""}
                    </p>
                  </div>
                  <Badge variant="success">{item.order.paymentStatus}</Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="rounded-lg border border-[#27272a] bg-[#09090b] px-3 py-2">
                    <span className="block text-[10px] uppercase text-[#71717a]">
                      Posts
                    </span>
                    <span className="text-base font-bold text-[#e9372f]">
                      {item.order.postQuota}
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#27272a] bg-[#09090b] px-3 py-2">
                    <span className="block text-[10px] uppercase text-[#71717a]">
                      Comments
                    </span>
                    <span className="text-base font-bold text-[#ed774e]">
                      {item.order.commentQuota}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#27272a] pt-3.5 text-[11px] text-[#a1a1aa]">
                <div className="flex flex-wrap items-center gap-3 font-mono">
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5 text-[#e2ba8e]" />
                    {item.assignedContributors.length} acc
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ListChecks className="h-3.5 w-3.5 text-[#ed774e]" />
                    {tasksCount} task{tasksCount === 1 ? "" : "s"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-[#10b981]" />
                    {actCount} log{actCount === 1 ? "" : "s"}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 font-semibold text-[#fafafa] transition-transform group-hover:translate-x-0.5 group-hover:text-[#e9372f]">
                  Open
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
