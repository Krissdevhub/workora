import { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import { getClientWalletData } from "@/app/actions/payments";
import { fetchCompletedMilestoneFundingTxs, isWalletEnabled } from "@/lib/financial";
import ContractDetailView from "./ContractDetailView";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Contract Details",
  description: "View contract scope, deliverables, payment milestones, and release escrow funds.",
};

export const dynamic = "force-dynamic";

interface ContractDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ClientContractDetailPage({
  params,
}: ContractDetailPageProps) {
  const { id } = await params;

  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect(`/login?redirectTo=/dashboard/client/contracts/${id}`);
  }

  const { clientProfile, user, adminClient } = clientData;

  // Fetch contract and relations
  const { data: contract, error } = await adminClient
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
        title,
        description
      ),
      freelancer_profiles (
        id,
        user_id,
        full_name,
        avatar_url,
        professional_headline,
        country,
        rating,
        review_count,
        profile_url_slug
      ),
      milestones (
        id,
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
        display_order
      )
    `)
    .eq("id", id)
    .single();

  if (error || !contract || contract.client_id !== clientProfile.id) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Contract Not Found or Access Denied
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          The requested contract could not be found or you do not have permission to view it.
        </p>
        <Link
          href="/dashboard/client/contracts"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#1B3A6B] text-white rounded-xl text-sm font-semibold hover:bg-[#152e55] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Contracts
        </Link>
      </div>
    );
  }

  // Fetch any existing review left for this contract, funding transactions, and wallet balance
  const [reviewRes, fundingTxs, walletRes] = await Promise.all([
    adminClient
      .from("reviews")
      .select("id, rating, title, comment, created_at")
      .eq("contract_id", id)
      .eq("reviewer_id", user.id)
      .maybeSingle(),
    fetchCompletedMilestoneFundingTxs(adminClient, { contractId: id }),
    getClientWalletData(),
  ]);

  const existingReview = reviewRes.data || null;
  const fundedMilestoneIds = new Set<string>(
    (fundingTxs || []).map((t: any) => t.milestone_id).filter(Boolean) as string[]
  );

  const formattedContract = {
    ...contract,
    project: contract.projects,
    freelancer: contract.freelancer_profiles,
    milestones: (contract.milestones || [])
      .map((m: any) => ({
        ...m,
        is_funded: m.status === "funded" || fundedMilestoneIds.has(m.id),
      }))
      .sort((a: any, b: any) => (a.display_order || 0) - (b.display_order || 0)),
    existingReview: existingReview || null,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <ContractDetailView
        contract={formattedContract}
        walletBalance={walletRes.data?.availableBalance ?? 0}
        walletCurrency={walletRes.data?.currency || contract.currency || "INR"}
        walletEnabled={isWalletEnabled()}
      />
    </div>
  );
}

