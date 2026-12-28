import { createAdminClient } from "@/lib/supabase/server";
import { isSampleProject } from "@/lib/marketplace/sampleListings";
import AdminProjectsClientView from "./AdminProjectsClientView";

export const metadata = {
  title: "Project Moderation & Early Access Samples | WEYVORA Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const adminClient = (await createAdminClient()) as any;

  const { data: rawProjects = [] } = await adminClient
    .from("projects")
    .select(`
      id,
      title,
      slug,
      budget_min,
      budget_max,
      currency,
      status,
      visibility,
      description,
      proposal_count,
      created_at,
      category:categories(name)
    `)
    .order("created_at", { ascending: false });

  const mappedProjects = rawProjects.map((p: any) => {
    const isSample = isSampleProject(p);
    return {
      id: p.id,
      title: p.title,
      slug: p.slug || "",
      category: p.category?.name || "General",
      budget_min: Number(p.budget_min || 0),
      budget_max: Number(p.budget_max || 0),
      currency: p.currency || "USD",
      status: p.status,
      visibility: p.visibility,
      is_sample: isSample,
      proposal_count: Number(p.proposal_count || 0),
      created_at: p.created_at,
    };
  });

  const sampleCount = mappedProjects.filter((p: any) => p.is_sample).length;
  const activeSampleCount = mappedProjects.filter(
    (p: any) => p.is_sample && p.status === "published"
  ).length;
  const genuineCount = mappedProjects.length - sampleCount;

  return (
    <AdminProjectsClientView
      initialProjects={mappedProjects}
      sampleCount={sampleCount}
      activeSampleCount={activeSampleCount}
      genuineCount={genuineCount}
    />
  );
}

