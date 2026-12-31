import { requireRole } from "@/features/auth/session";
import { listClientDeliverables } from "@/features/deliverables/queries";
import { ClientDeliverablesView } from "@/features/deliverables/components/client-deliverables-view";
import type { DeliverableStatus, DeliverableType } from "@/types/database";

export default async function ClientDeliverablesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string; page?: string }>;
}) {
  const { userId } = await requireRole("client");
  const params = await searchParams;

  const type = (params.type as DeliverableType | "all") || "all";
  const status = (params.status as DeliverableStatus | "all") || "all";
  const page = Number(params.page) || 1;

  const data = await listClientDeliverables({
    clientId: userId,
    type,
    status,
    page,
    pageSize: 15,
  });

  // Status breakdown across all of the client's work (unfiltered) so the
  // "what's done / what's left" summary stays accurate regardless of filters.
  const all = await listClientDeliverables({
    clientId: userId,
    type: "all",
    status: "all",
    page: 1,
    pageSize: 50,
  });
  const summary = {
    total: all.total,
    published: all.items.filter((i) => i.status === "published").length,
    awaitingReview: all.items.filter((i) => i.status === "client_review").length,
    inProgress: all.items.filter(
      (i) =>
        i.status === "drafting" ||
        i.status === "changes_requested" ||
        i.status === "approved"
    ).length,
    notStarted: all.items.filter((i) => i.status === "queued").length,
  };

  return (
    <ClientDeliverablesView
      data={data}
      summary={summary}
      initialType={type}
      initialStatus={status}
    />
  );
}
