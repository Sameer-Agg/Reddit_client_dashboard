import { requireRole } from "@/features/auth/session";
import { listClientTasks } from "@/features/tasks/queries";
import { ClientTasksManager } from "@/features/tasks/components/client-tasks-manager";

export default async function PortalTasksPage() {
  const { userId } = await requireRole("client");
  const { projects, tasks } = await listClientTasks(userId);

  return <ClientTasksManager projects={projects} initialTasks={tasks} />;
}
