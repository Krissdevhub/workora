import { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import EditProjectForm from "./EditProjectForm";

export const metadata: Metadata = {
  title: "Edit Project Listing | Client Portal | WEYVORA",
  description: "Modify scope, deliverables, budget parameters, and lifecycle status for your project.",
};

interface EditProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProjectPage({ params }: EditProjectPageProps) {
  const { id } = await params;
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Fetch client profile
  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile) {
    redirect("/dashboard/client");
  }

  // 2. Fetch project
  const { data: project } = await adminClient
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!project || project.client_id !== clientProfile.id) {
    redirect("/dashboard/client/projects");
  }

  // 3. Check if proposals or contracts exist
  const { count: proposalCount } = await adminClient
    .from("proposals")
    .select("*", { count: "exact", head: true })
    .eq("project_id", id);

  const { count: contractCount } = await adminClient
    .from("contracts")
    .select("*", { count: "exact", head: true })
    .eq("project_id", id);

  // 4. Fetch categories
  const { data: categories } = await adminClient
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("name");

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={`/dashboard/client/projects/${project.id}`}
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1.5"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Project Details
        </Link>
      </div>

      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Edit Project Specification
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Update deliverables, timeline, or adjust project lifecycle visibility.
        </p>
      </div>

      <EditProjectForm
        project={project}
        categories={categories || []}
        hasProposals={Boolean(proposalCount && proposalCount > 0)}
        hasContracts={Boolean(contractCount && contractCount > 0)}
      />
    </div>
  );
}

