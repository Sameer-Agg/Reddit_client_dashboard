import { requireRole } from "@/features/auth/session";
import { listAllAdminTasks } from "@/features/tasks/queries";
import { listAdminOrdersWithAssignments } from "@/features/projects/queries";
import { AdminDailyWork } from "@/features/tasks/components/admin-daily-work";

export default async function AdminDailyWorkPage() {
  await requireRole("admin");

  const [tasks, boardData] = await Promise.all([
    listAllAdminTasks(),
    listAdminOrdersWithAssignments(),
  ]);

  return <AdminDailyWork initialTasks={tasks} orders={boardData.orders} />;
}
