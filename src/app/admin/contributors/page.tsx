import { requireRole } from "@/features/auth/session";
import {
  listBrandAccounts,
  listClientOptions,
  listContributors,
} from "@/features/contributors/queries";
import { ContributorsManager } from "@/features/contributors/components/contributors-manager";
import type { ContributorStatus } from "@/types/database";


export default async function AdminContributorsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  await requireRole("admin");
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const search = params.q ?? "";
  const status = (params.status as ContributorStatus | "all") || "all";

  const [contributors, brandAccounts, clientOptions] = await Promise.all([
    listContributors({ page, pageSize: 15, search, status }),
    listBrandAccounts({ page: 1, pageSize: 50, search }),
    listClientOptions(),
  ]);

  return (
    <ContributorsManager
      contributors={contributors}
      brandAccounts={brandAccounts}
      clientOptions={clientOptions}
      initialSearch={search}
      initialStatus={status}
    />
  );
}
