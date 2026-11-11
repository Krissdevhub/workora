import { getAdminContractsList } from "@/app/actions/super-admin";
import { ContractsClientView } from "./ContractsClientView";

export const dynamic = "force-dynamic";

export default async function AdminContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  const resolved = await searchParams;
  const data = await getAdminContractsList({
    search: resolved.search,
    status: resolved.status,
    page: resolved.page ? parseInt(resolved.page) : 1,
  });

  return <ContractsClientView initialData={data} />;
}
