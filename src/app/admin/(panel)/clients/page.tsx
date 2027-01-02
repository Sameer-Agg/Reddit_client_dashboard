import { requireRole } from "@/features/auth/session";
import { listClients } from "@/features/clients/queries";
import { listPackages } from "@/features/packages/queries";
import { listContributors } from "@/features/contributors/queries";
import { ClientsManager } from "@/features/clients/components/clients-manager";

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  await requireRole("admin");
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const search = params.q ?? "";

  const [data, packagesRes, accountsRes] = await Promise.all([
    listClients({ page, pageSize: 15, search }),
    listPackages(),
    listContributors({ page: 1, pageSize: 50, status: "active" }),
  ]);

  return (
    <ClientsManager
      initialData={data}
      initialSearch={search}
      packages={packagesRes.items.filter((p) => p.is_active)}
      accounts={accountsRes.items}
    />
  );
}
