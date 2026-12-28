import { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProposalWalletCoverage } from "@/app/actions/client";
import { isWalletEnabled } from "@/lib/financial";
import ProposalDetailsView from "./ProposalDetailsView";

export const metadata: Metadata = {
  title: "Candidate Proposal Details | Client Portal",
  description: "Evaluate applicant technical approach, milestone pricing, verified score percentiles, and initiate contracts.",
};

interface ProposalPageProps {
  params: Promise<{ proposalId: string }>;
}

export default async function ClientProposalDetailsPage({ params }: ProposalPageProps) {
  const { proposalId } = await params;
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

  // 2. Fetch proposal with project and freelancer profile
  const { data: proposal, error: propErr } = await adminClient
    .from("proposals")
    .select(`
      *,
      project:projects(
        id,
        title,
        client_id,
        budget_min,
        budget_max,
        currency,
        project_type,
        experience_level,
        status
      ),
      freelancer:freelancer_profiles(
        id,
        user_id,
        full_name,
        professional_headline,
        bio,
        hourly_rate,
        rating,
        review_count,
        country,
        avatar_url,
        identity_verification_status,
        total_projects_completed
      )
    `)
    .eq("id", proposalId)
    .maybeSingle();

  if (propErr || !proposal) {
    redirect("/dashboard/client/projects");
  }

  // 3. Security Check: Client Ownership
  if (proposal.project?.client_id !== clientProfile.id) {
    redirect("/dashboard/client/projects");
  }

  const walletEnabled = isWalletEnabled();

  // 4. Fetch certificates/assessments and initial 30% wallet coverage status
  const [{ data: certificates }, walletCoverage] = await Promise.all([
    adminClient
      .from("certificates")
      .select("id, skill_name, percentage, achievement_level, issued_at, verification_url")
      .eq("user_id", proposal.freelancer?.user_id)
      .eq("status", "active"),
    walletEnabled ? getProposalWalletCoverage(proposalId).catch(() => null) : Promise.resolve(null),
  ]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link
        href={`/dashboard/client/projects/${proposal.project_id}/proposals`}
        className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1.5"
      >
        <ChevronLeft className="h-4 w-4" /> Back to Candidate Proposals
      </Link>

      <ProposalDetailsView
        proposal={proposal}
        project={proposal.project}
        freelancer={proposal.freelancer}
        certificates={certificates || []}
        initialWalletCoverage={walletCoverage}
        walletEnabled={walletEnabled}
      />
    </div>
  );
}

