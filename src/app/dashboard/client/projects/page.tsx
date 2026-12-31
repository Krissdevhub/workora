import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, Clock, CheckCircle2, ChevronRight, Eye, FolderPlus } from "lucide-react";
import { parseHiringMetadata } from "@/lib/client-utils";
import { formatCurrency, formatBudgetRange } from "@/lib/currency";

export const metadata = {
  title: "My Projects",
};

export default async function ClientProjectsListPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get client profile using adminClient
  let { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id, hiring_requirements")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile) {
    const { data: newProfile } = await adminClient
      .from("client_profiles")
      .insert({
        user_id: user.id,
        full_name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Client",
      })
      .select("id, hiring_requirements")
      .single();
    clientProfile = newProfile;
  }

  const clientId = clientProfile?.id;
  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const preferredCurrency = hiringMeta.currency_preference || "USD";

  // Fetch only projects owned by THIS authenticated client
  const { data: projects = [] } = await adminClient
    .from("projects")
    .select(`
      id,
      title,
      description,
      project_type,
      budget_min,
      budget_max,
      currency,
      status,
      visibility,
      proposal_count,
      created_at,
      deadline
    `)
    .eq("client_id", clientId)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });

  const projectsList = projects || [];
  const projectIds = projectsList.map((p: any) => p.id);

  // Fetch actual proposal counts from database
  const proposalCountsByProjectId: Record<string, number> = {};
  if (projectIds.length > 0) {
    const { data: propRows } = await adminClient
      .from("proposals")
      .select("project_id")
      .in("project_id", projectIds);

    (propRows || []).forEach((r: any) => {
      if (r.project_id) {
        proposalCountsByProjectId[r.project_id] =
          (proposalCountsByProjectId[r.project_id] || 0) + 1;
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-6 border-b border-[#E5E3DC]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1915]">
            My Project Postings
          </h1>
          <p className="text-xs text-[#7A7670] mt-1">
            Track published requirements, manage applicant proposals, and oversee active milestones.
          </p>
        </div>

        <Link href="/dashboard/client/projects/new">
          <Button variant="primary" size="sm">
            <PlusCircle className="h-4 w-4 mr-1.5" /> Post New Project
          </Button>
        </Link>
      </div>

      {projectsList.length === 0 ? (
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
            <FolderPlus className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[#1A1915]">
            No projects posted yet
          </h2>
          <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
            Post your first project — we will personally review it, match vetted freelancers, and contact you within 2 business days.
          </p>
          <div className="pt-2">
            <Link href="/dashboard/client/projects/new">
              <Button variant="primary" size="sm">
                <PlusCircle className="h-4 w-4 mr-1.5" /> Post Your First Project
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {projectsList.map((project: any) => {
            const formattedBudget = formatBudgetRange(
              project.budget_min,
              project.budget_max,
              project.currency || "USD",
              preferredCurrency
            );

            const postedDate = new Date(project.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            const effectiveStatus =
              project.status === "paused" || project.visibility === "paused"
                ? "paused"
                : project.status;

            return (
              <div
                key={project.id}
                className="card p-6 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B] transition-colors shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        effectiveStatus === "published" || effectiveStatus === "receiving_proposals"
                          ? "green"
                          : effectiveStatus === "paused"
                          ? "amber"
                          : "neutral"
                      }
                      size="sm"
                      className="capitalize"
                    >
                      {effectiveStatus.replace("_", " ")}
                    </Badge>
                    <Badge variant="neutral" size="sm" className="capitalize">
                      {project.project_type === "fixed" ? "Fixed Price" : "Hourly"}
                    </Badge>
                    <span className="text-xs text-[#7A7670]">Posted {postedDate}</span>
                  </div>

                  <h2 className="text-base font-bold text-[#1A1915]">
                    <Link
                      href={`/dashboard/client/projects/${project.id}`}
                      className="hover:text-[#1B3A6B] transition-colors"
                    >
                      {project.title}
                    </Link>
                  </h2>

                  <p className="text-xs text-[#7A7670] line-clamp-2 max-w-2xl">
                    {project.description}
                  </p>
                </div>

                <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-[#E5E3DC] gap-2">
                  <span className="text-xl font-extrabold text-[#1A1915]">
                    {formattedBudget}
                  </span>

                  {(() => {
                    const actualCount =
                      proposalCountsByProjectId[project.id] ?? project.proposal_count ?? 0;
                    return (
                      <Link href={`/dashboard/client/projects/${project.id}/proposals`}>
                        <Button variant="primary" size="sm">
                          Review {actualCount} {actualCount === 1 ? "Proposal" : "Proposals"}{" "}
                          <ChevronRight className="h-3.5 w-3.5 ml-1" />
                        </Button>
                      </Link>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
