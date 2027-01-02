import Link from "next/link";
import { ClipboardList, UserCheck, UserPlus, Users } from "lucide-react";
import { requireRole } from "@/features/auth/session";
import { listAdminOrdersWithAssignments } from "@/features/projects/queries";
import { listAllAdminTasks } from "@/features/tasks/queries";
import { listAllAdminAccountActivities } from "@/features/accounts/queries";
import { AdminOrdersBoard } from "@/features/projects/components/admin-orders-board";

export default async function AdminOrdersPage() {
  await requireRole("admin");
  const [{ orders, accounts }, tasks, activities] = await Promise.all([
    listAdminOrdersWithAssignments(),
    listAllAdminTasks(),
    listAllAdminAccountActivities(),
  ]);

  const totalAssigned = orders.reduce(
    (sum, o) => sum + o.assignedContributors.length,
    0
  );
  const availableAccounts = accounts.filter((a) => a.status === "active").length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      {/* Stitch Hero Card */}
      <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-gradient-to-br from-[#141416] via-[#18181b] to-[#141416] px-6 py-7 shadow-xl shadow-black/40 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#e9372f]/12 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e9372f]/30 bg-[#e9372f]/10 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ed774e]">
              Orders &amp; Account Assignment
            </span>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#fafafa] sm:text-3xl">
              Client Orders
            </h1>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              Assign Reddit accounts to incoming orders — clients see assigned
              accounts immediately in their portal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/contributors"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#3f3f46] bg-[#09090b] px-4 text-xs font-semibold text-[#fafafa] transition-colors hover:border-[#e9372f]"
            >
              <UserCheck className="h-4 w-4 text-[#ed774e]" aria-hidden="true" />
              Accounts ({accounts.length})
            </Link>
            <Link
              href="/admin/clients"
              className="kl-gradient-bg inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold text-white shadow-md shadow-[#e9372f]/20 transition-opacity hover:opacity-95"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Add Client
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-5">
          <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
            <span className="font-mono uppercase tracking-wider">
              Active Orders
            </span>
            <ClipboardList className="h-4 w-4 text-[#e9372f]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#fafafa]">
            {orders.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-5">
          <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
            <span className="font-mono uppercase tracking-wider">
              Accounts Assigned
            </span>
            <Users className="h-4 w-4 text-[#ed774e]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#fafafa]">
            {totalAssigned}
          </p>
        </div>

        <div className="rounded-2xl border border-[#27272a] bg-[#141416] p-5">
          <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
            <span className="font-mono uppercase tracking-wider">
              Available Pool
            </span>
            <UserCheck className="h-4 w-4 text-[#e2ba8e]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#fafafa]">
            {availableAccounts}
          </p>
        </div>
      </div>

      <AdminOrdersBoard
        initialOrders={orders}
        accounts={accounts}
        initialTasks={tasks}
        initialActivities={activities}
      />
    </div>
  );
}
