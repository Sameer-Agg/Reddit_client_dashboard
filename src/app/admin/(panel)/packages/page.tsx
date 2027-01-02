import { requireRole } from "@/features/auth/session";
import { listClientOptions } from "@/features/contributors/queries";
import {
  listOrdersWithProjects,
  listPackages,
} from "@/features/packages/queries";
import { listPublicOrders } from "@/features/store/queries";
import { PackagesOrdersManager } from "@/features/packages/components/packages-orders-manager";
import { AdminPublicOrders } from "@/features/store/components/admin-public-orders";

export default async function AdminPackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireRole("admin");
  const params = await searchParams;
  const page = Number(params.page) || 1;

  const [packagesRes, ordersRes, clientOptions, publicOrdersRes] =
    await Promise.all([
      listPackages(),
      listOrdersWithProjects({ page, pageSize: 15 }),
      listClientOptions(),
      listPublicOrders(),
    ]);

  return (
    <>
      <PackagesOrdersManager
        packages={packagesRes.items}
        orders={ordersRes}
        clientOptions={clientOptions}
      />
      <AdminPublicOrders orders={publicOrdersRes.items} />
    </>
  );
}
