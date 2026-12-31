import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/session";
import { getAdminProjectDetail } from "@/features/projects/queries";
import { listProjectDeliverables } from "@/features/deliverables/queries";
import { listProjectMessages } from "@/features/chat/queries";
import { listPackages } from "@/features/packages/queries";
import { ProjectDetailWorkspace } from "@/features/projects/components/project-detail-workspace";


export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId, profile } = await requireRole("admin");
  const { id } = await params;

  const [detail, deliverables, messages, packagesRes] = await Promise.all([
    getAdminProjectDetail(id),
    listProjectDeliverables(id),
    listProjectMessages(id, userId, "admin"),
    listPackages(),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <ProjectDetailWorkspace
      detail={detail}
      deliverables={deliverables}
      initialMessages={messages ?? []}
      packages={packagesRes.items.filter((p) => p.is_active)}
      currentUser={{ id: userId, name: profile.name }}
    />
  );
}
