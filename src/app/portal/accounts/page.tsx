import { requireRole } from "@/features/auth/session";
import { listClientAssignedAccountsWithActivity } from "@/features/accounts/queries";
import { ClientAccountsGrid } from "@/features/accounts/components/client-accounts-grid";
import { RealtimeRefresh } from "@/components/realtime-refresh";

export default async function PortalAssignedAccountsPage() {
  const { userId } = await requireRole("client");
  const accounts = await listClientAssignedAccountsWithActivity(userId);

  const totalActivities = accounts.reduce(
    (sum, a) => sum + a.activities.length,
    0
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <RealtimeRefresh
        channelName={`portal-accounts:${userId}`}
        tables="assignments,contributors,account_activities,deliverables"
      />

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#27272a] bg-gradient-to-br from-[#141416] via-[#18181b] to-[#141416] px-6 py-6 shadow-xl shadow-black/40 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ed774e]">
              Assigned Profiles &amp; Usage Log
            </span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#fafafa] sm:text-3xl">
              Assigned <span className="kl-gradient-text">Reddit Accounts</span>
            </h1>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              See every Reddit account assigned to your campaign, its{" "}
              <span className="kl-highlight">current status</span>, and where it
              has been used.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl border border-[#27272a] bg-[#09090b] px-4 py-2 text-center">
              <p className="font-mono text-lg font-bold text-[#fafafa]">
                {accounts.length}
              </p>
              <p className="font-mono text-[10px] uppercase text-[#71717a]">
                Accounts
              </p>
            </div>
            <div className="rounded-xl border border-[#27272a] bg-[#09090b] px-4 py-2 text-center">
              <p className="font-mono text-lg font-bold text-[#ed774e]">
                {totalActivities}
              </p>
              <p className="font-mono text-[10px] uppercase text-[#71717a]">
                Actions Logged
              </p>
            </div>
          </div>
        </div>
      </div>

      <ClientAccountsGrid accounts={accounts} />
    </div>
  );
}
