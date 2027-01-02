import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/session";
import {
  getAdminProjectDetail,
  listAdminOrdersWithAssignments,
} from "@/features/projects/queries";
import { releaseUnusedAccountsForProject } from "@/features/projects/actions";
import { listPackages } from "@/features/packages/queries";
import { listProjectTasksForAdmin } from "@/features/tasks/queries";
import { listAllAdminAccountActivities } from "@/features/accounts/queries";
import { ProjectDetailWorkspace } from "@/features/projects/components/project-detail-workspace";


export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("admin");
  const { id } = await params;

  await releaseUnusedAccountsForProject(id);

  const [detail, packagesRes, tasks, allActivities, boardData] =
    await Promise.all([
      getAdminProjectDetail(id),
      listPackages(),
      listProjectTasksForAdmin(id),
      listAllAdminAccountActivities(),
      listAdminOrdersWithAssignments(),
    ]);

  if (!detail) {
    notFound();
  }

  const projectActivities = allActivities.filter((a) => a.project_id === id);
  const assignedElsewhereIds = boardData.orders
    .filter((o) => o.projectId !== id)
    .flatMap((o) => o.assignedContributors.map((c) => c.id));

  return (
    <ProjectDetailWorkspace
      detail={detail}
      packages={packagesRes.items.filter((p) => p.is_active)}
      allAccounts={boardData.accounts}
      assignedElsewhereIds={assignedElsewhereIds}
      initialTasks={tasks}
      initialActivities={projectActivities}
    />
  );
}
