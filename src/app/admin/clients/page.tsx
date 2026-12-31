import { requireRole } from "@/features/auth/session";
import { listClients } from "@/features/clients/queries";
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

  const data = await listClients({ page, pageSize: 15, search });

  return <ClientsManager initialData={data} initialSearch={search} />;
}
