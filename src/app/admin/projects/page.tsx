import Link from "next/link";
import { ExternalLink, FileText } from "lucide-react";
import { requireRole } from "@/features/auth/session";
import { listAdminProjects } from "@/features/packages/queries";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ProjectStatus } from "@/types/database";


const statusVariant: Record<ProjectStatus, BadgeVariant> = {
  active: "success",
  paused: "warning",
  completed: "primary",
  archived: "neutral",
};

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireRole("admin");
  const params = await searchParams;
  const page = Number(params.page) || 1;

  const projects = await listAdminProjects({ page, pageSize: 15 });

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-muted">
            All client campaigns created from orders.
          </p>
        </div>
        <Link
          href="/admin/packages"
          className="inline-flex h-10 items-center justify-center rounded-[var(--radius)] bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          New order &amp; project
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
            All Projects ({projects.total})
          </CardTitle>
          <CardDescription>
            Open a project to manage assignments, deliverables, chat, and
            internal notes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {projects.error ? (
            <div
              role="alert"
              className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
            >
              {projects.error}
            </div>
          ) : projects.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No projects yet. Create an order in Packages &amp; Orders to
              initialize a project.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th className="py-3 pr-4 font-medium">Brand / Project</th>
                    <th className="py-3 pr-4 font-medium">Client</th>
                    <th className="py-3 pr-4 font-medium">Plan Quotas</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {projects.items.map((proj) => (
                    <tr key={proj.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{proj.brand_name}</div>
                        {proj.target_subreddits.length > 0 ? (
                          <div className="text-xs text-muted">
                            {proj.target_subreddits.slice(0, 3).join(", ")}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4">
                        <div>{proj.client_name}</div>
                        {proj.client_company ? (
                          <div className="text-xs text-muted">
                            {proj.client_company}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{proj.package_name}</div>
                        <div className="text-xs text-muted">
                          {proj.post_quota} posts · {proj.comment_quota}{" "}
                          comments
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusVariant[proj.status]}>
                          {proj.status}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/admin/projects/${proj.id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Manage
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
