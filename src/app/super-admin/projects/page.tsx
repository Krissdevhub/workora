import { getAdminProjectsList } from "@/app/actions/super-admin";
import { ProjectsAdminClientView } from "./ProjectsAdminClientView";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const data = await getAdminProjectsList({
    search: resolvedParams.search,
    status: resolvedParams.status,
    page: resolvedParams.page ? parseInt(resolvedParams.page) : 1,
  });

  return <ProjectsAdminClientView initialData={data} />;
}

