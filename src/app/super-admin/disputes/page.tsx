import { getAdminDisputesList } from "@/app/actions/super-admin";
import { DisputesClientView } from "./DisputesClientView";

export const dynamic = "force-dynamic";

export default async function AdminDisputesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const resolved = await searchParams;
  const data = await getAdminDisputesList({
    status: resolved.status,
    page: resolved.page ? parseInt(resolved.page) : 1,
  });

  return <DisputesClientView initialData={data} />;
}

