import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ExternalLink,
  FolderKanban,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import { requireRole } from "@/features/auth/session";
import { getAdminDashboardData } from "@/features/audit/queries";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


export default async function AdminDashboardPage() {
  const { profile } = await requireRole("admin");
  const { counts, upcomingDeliverables } = await getAdminDashboardData();

  const cards = [
    {
      label: "Active Projects",
      value: counts.activeProjectsCount,
      icon: <FolderKanban className="h-4 w-4 text-primary" aria-hidden="true" />,
      href: "/admin/projects",
    },
    {
      label: "Items Due (Today / Overdue)",
      value: counts.itemsDueCount,
      icon: <ShieldAlert className="h-4 w-4 text-danger" aria-hidden="true" />,
      href: "/admin/projects",
    },
    {
      label: "Awaiting Client Review",
      value: counts.awaitingReviewCount,
      icon: <Clock className="h-4 w-4 text-warning" aria-hidden="true" />,
      href: "/admin/projects",
    },
    {
      label: "Unread Client Messages",
      value: counts.unreadMessagesCount,
      icon: <MessageSquare className="h-4 w-4 text-success" aria-hidden="true" />,
      href: "/admin/projects",
    },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#477699] px-6 py-7 text-white shadow-[0_24px_55px_-38px_rgba(29,62,85,.8)] sm:px-8 sm:py-8">
        <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-16 h-44 w-44 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/85"><span className="h-1.5 w-1.5 rounded-full bg-[#ef8b64]" /> Agency overview</div>
            <h1 className="text-3xl font-semibold tracking-[-0.05em] sm:text-4xl">Good morning, {profile.name}</h1>
            <p className="mt-2 max-w-xl text-sm text-white/75 sm:text-base">Here’s what needs attention across your client work today.</p>
          </div>
          <Link href="/admin/projects" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#ef8b64] px-4 text-sm font-semibold text-[#19364b] shadow-sm transition-transform hover:-translate-y-0.5">Open projects <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href}>
            <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="font-medium">
                  {c.label}
                </CardDescription>
                {c.icon}
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight">
                  {c.value}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Deliverables Queue</CardTitle>
          <CardDescription>
            Next deliverables ordered by due date across all active projects.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {upcomingDeliverables.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              No pending deliverables right now.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th className="py-3 pr-4 font-medium">Project</th>
                    <th className="py-3 pr-4 font-medium">Deliverable</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Due Date</th>
                    <th className="py-3 text-right font-medium">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {upcomingDeliverables.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 pr-4 font-medium">{d.brand_name}</td>
                      <td className="py-3 pr-4 capitalize">
                        {d.type} · {d.subreddit}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="neutral">
                          {d.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {d.due_date || "—"}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/admin/projects/${d.project_id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Open
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
