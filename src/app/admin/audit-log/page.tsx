import Link from "next/link";
import { ScrollText } from "lucide-react";
import { requireRole } from "@/features/auth/session";
import { listAuditLogs } from "@/features/audit/queries";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


export default async function AdminAuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; entity?: string }>;
}) {
  await requireRole("admin");
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const entityType = params.entity ?? "all";

  const logs = await listAuditLogs({ page, pageSize: 25, entityType });
  const totalPages = Math.max(1, Math.ceil(logs.total / logs.pageSize));

  const entityTypes = [
    "all",
    "profile",
    "contributor",
    "brand_account",
    "package",
    "order",
    "project",
    "assignment",
    "deliverable",
    "internal_note",
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Audit Log</h1>
          <p className="text-sm text-muted">
            Immutable record of administrative actions across the portal.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {entityTypes.map((type) => (
            <Link
              key={type}
              href={`/admin/audit-log?entity=${type}&page=1`}
              className={`rounded-[var(--radius)] border px-2.5 py-1 text-xs font-medium ${
                entityType === type
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {type}
            </Link>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-primary" aria-hidden="true" />
            Events ({logs.total})
          </CardTitle>
          <CardDescription>
            Admin-only visibility enforced via Row Level Security.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logs.error ? (
            <div
              role="alert"
              className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
            >
              {logs.error}
            </div>
          ) : logs.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No audit log entries found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th className="py-3 pr-4 font-medium">Timestamp</th>
                    <th className="py-3 pr-4 font-medium">Actor</th>
                    <th className="py-3 pr-4 font-medium">Action</th>
                    <th className="py-3 pr-4 font-medium">Entity</th>
                    <th className="py-3 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.items.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 pr-4 text-xs text-muted whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-medium">
                        {log.actor_name}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="neutral">{log.action}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted">
                        {log.entity_type}
                        {log.entity_id ? ` (${log.entity_id.slice(0, 8)}…)` : ""}
                      </td>
                      <td className="py-3 font-mono text-xs text-muted">
                        {Object.keys(log.metadata).length > 0
                          ? JSON.stringify(log.metadata)
                          : "—"}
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
                Page {logs.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                {logs.page > 1 ? (
                  <Link
                    href={`/admin/audit-log?entity=${entityType}&page=${logs.page - 1}`}
                    className="rounded-[var(--radius)] border border-border px-3 py-1.5 hover:bg-background"
                  >
                    Previous
                  </Link>
                ) : null}
                {logs.page < totalPages ? (
                  <Link
                    href={`/admin/audit-log?entity=${entityType}&page=${logs.page + 1}`}
                    className="rounded-[var(--radius)] border border-border px-3 py-1.5 hover:bg-background"
                  >
                    Next
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
