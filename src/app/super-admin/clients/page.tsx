import { getAdminClientsDirectory } from "@/app/actions/super-admin";
import { ClientsClientView } from "./ClientsClientView";

export const dynamic = "force-dynamic";

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; verification?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const data = await getAdminClientsDirectory({
    search: resolvedParams.search,
    status: resolvedParams.status,
    verification: resolvedParams.verification,
    page: resolvedParams.page ? parseInt(resolvedParams.page) : 1,
  });

  return <ClientsClientView initialData={data} />;
}

