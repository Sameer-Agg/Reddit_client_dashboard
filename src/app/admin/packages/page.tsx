import { requireRole } from "@/features/auth/session";
import { listClientOptions } from "@/features/contributors/queries";
import {
  listOrdersWithProjects,
  listPackages,
} from "@/features/packages/queries";
import { PackagesOrdersManager } from "@/features/packages/components/packages-orders-manager";


export default async function AdminPackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireRole("admin");
  const params = await searchParams;
  const page = Number(params.page) || 1;

  const [packagesRes, ordersRes, clientOptions] = await Promise.all([
    listPackages(),
    listOrdersWithProjects({ page, pageSize: 15 }),
    listClientOptions(),
  ]);

  return (
    <PackagesOrdersManager
      packages={packagesRes.items}
      orders={ordersRes}
      clientOptions={clientOptions}
    />
  );
}
