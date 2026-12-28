import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProjects } from "@/app/actions/projects";
import BrowseProjectsClientView from "./BrowseProjectsClientView";

export const metadata = {
  title: "Discover Opportunities | WEYVORA Marketplace",
  description:
    "Explore verified fixed-price and hourly opportunities across AI, web, mobile, and cloud engineering.",
};

interface BrowseProjectsPageProps {
  searchParams?: Promise<Record<string, string | string[]>>;
}

export default async function BrowseProjectsPage({
  searchParams,
}: BrowseProjectsPageProps) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const params = (await searchParams) || {};
  const q = typeof params.q === "string" ? params.q : undefined;
  const category = typeof params.category === "string" ? params.category : undefined;
  const type = typeof params.type === "string" ? params.type : undefined;
  const experience = typeof params.experience === "string" ? params.experience : undefined;
  const sort = typeof params.sort === "string" ? params.sort : "newest";
  const page = Number(params.page) || 1;
  const pageSize = Number(params.pageSize) || 50;
  const directProjectId = typeof params.project === "string" ? params.project : undefined;

  // Query categories for filter dropdown
  const { data: categories = [] } = await adminClient
    .from("categories")
    .select("id, name, slug")
    .order("name", { ascending: true });

  // Query sanitized projects
  const res = await getProjects({
    search: q,
    category,
    projectType: type,
    experienceLevel: experience,
    sort,
    page,
    pageSize,
  });

  return (
    <BrowseProjectsClientView
      initialProjects={res.data}
      totalCount={res.count}
      categories={categories || []}
      currentPage={res.page}
      pageSize={res.pageSize}
      user={user}
      searchParams={{
        q,
        category,
        type,
        experience,
        sort,
        pageSize: pageSize.toString(),
        project: directProjectId,
      }}
    />
  );
}
