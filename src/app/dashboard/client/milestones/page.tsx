import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import { getClientWalletData } from "@/app/actions/payments";
import ClientMilestonesList from "./ClientMilestonesList";
import { ListTodo } from "lucide-react";

export const metadata: Metadata = {
  title: "Milestone Management | Workora Client Portal",
  description: "Review deliverables, inspect code submissions, request revisions, and release escrow funds.",
};

export const dynamic = "force-dynamic";

interface MilestonesPageProps {
  searchParams: Promise<{ contractId?: string }>;
}

export default async function ClientMilestonesPage({
  searchParams,
}: MilestonesPageProps) {
  const { contractId } = await searchParams;

  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/login?redirectTo=/dashboard/client/milestones");
  }

  const { clientProfile, user, adminClient } = clientData;

  // First fetch the client's contract IDs
  const { data: clientContracts } = await adminClient
    .from("contracts")
    .select("id")
    .eq("client_id", clientProfile.id);

  const contractIds = (clientContracts || []).map((c: any) => c.id);

  let milestones: any[] = [];
  if (contractIds.length > 0) {
    const [milestonesRes, fundingTxsRes] = await Promise.all([
      adminClient
        .from("milestones")
        .select(`
          id,
          contract_id,
          title,
          description,
          amount,
          currency,
          due_date,
          status,
          deliverables,
          submission_notes,
          submitted_at,
          approved_at,
          revision_count,
          display_order,
          contracts (
            id,
            title,
            project_id,
            freelancer_profiles (
              id,
              user_id,
              full_name,
              avatar_url,
              professional_headline
            )
          )
        `)
        .in("contract_id", contractIds)
        .order("created_at", { ascending: false }),
      adminClient
        .from("transactions")
        .select("milestone_id")
        .eq("from_user_id", user.id)
        .eq("type", "milestone_funding")
        .eq("status", "completed"),
    ]);

    const { data: milestonesData, error } = milestonesRes;
    const fundedSet = new Set<string>(
      (fundingTxsRes.data || []).map((t: any) => t.milestone_id).filter(Boolean)
    );

    if (error) {
      console.error("Error fetching milestones:", error.message);
    }

    milestones = (milestonesData || []).map((m: any) => ({
      ...m,
      is_funded: m.status === "funded" || fundedSet.has(m.id),
      contract: m.contracts
        ? {
            id: m.contracts.id,
            title: m.contracts.title,
            project_id: m.contracts.project_id,
            freelancer: m.contracts.freelancer_profiles,
          }
        : undefined,
    }));
  }

  const walletRes = await getClientWalletData();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <ListTodo className="w-4 h-4 text-[#1B3A6B]" />
          <span>Work Management</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Milestone Management
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Review work deliverables submitted by talent, request technical revisions, and sign off on escrow payments.
        </p>
      </div>

      <ClientMilestonesList
        initialMilestones={milestones}
        selectedContractId={contractId}
        walletBalance={walletRes.data?.availableBalance ?? 0}
        walletCurrency={walletRes.data?.currency || "INR"}
      />
    </div>
  );
}

