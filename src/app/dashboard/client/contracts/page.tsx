import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import ClientContractsList from "./ClientContractsList";
import { FileCheck2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Contracts & Engagements | WEYVORA Client Portal",
  description: "Manage active and historical freelance contracts, deliverables, and milestone agreements.",
};

export const dynamic = "force-dynamic";

export default async function ClientContractsPage() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/auth/login?role=client");
  }

  const { clientProfile, adminClient } = clientData;

  // Fetch contracts belonging to this client profile
  const { data: contractsData, error } = await adminClient
    .from("contracts")
    .select(`
      id,
      project_id,
      proposal_id,
      client_id,
      freelancer_id,
      title,
      description,
      project_type,
      total_amount,
      currency,
      platform_commission_rate,
      platform_commission_amount,
      freelancer_amount,
      status,
      start_date,
      end_date,
      completed_at,
      created_at,
      projects (
        id,
        title
      ),
      freelancer_profiles (
        id,
        user_id,
        full_name,
        avatar_url,
        professional_headline,
        rating,
        profile_url_slug
      ),
      milestones (
        id,
        status,
        amount
      )
    `)
    .eq("client_id", clientProfile.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching client contracts:", error.message);
  }

  const contracts = (contractsData || []).map((c: any) => ({
    ...c,
    project: c.projects,
    freelancer: c.freelancer_profiles,
    milestones: c.milestones || [],
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <FileCheck2 className="w-4 h-4 text-[#1B3A6B]" />
          <span>Work Management</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Contracts & Engagements
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Track deliverables, manage active freelancer agreements, and audit platform escrow terms.
        </p>
      </div>

      <ClientContractsList initialContracts={contracts} />
    </div>
  );
}

