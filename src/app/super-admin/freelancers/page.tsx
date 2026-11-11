import { getAdminFreelancersDirectory } from "@/app/actions/super-admin";
import { FreelancersClientView } from "./FreelancersClientView";

export const dynamic = "force-dynamic";

export default async function AdminFreelancersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; verification?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const data = await getAdminFreelancersDirectory({
    search: resolvedParams.search,
    status: resolvedParams.status,
    verification: resolvedParams.verification,
    page: resolvedParams.page ? parseInt(resolvedParams.page) : 1,
  });

  return <FreelancersClientView initialData={data} />;
}

