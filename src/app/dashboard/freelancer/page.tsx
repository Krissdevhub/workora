import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  calculateFreelancerProfileCompletion,
  isGenuinePortfolioProject,
} from "@/lib/freelancer-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Award,
  Search,
  ShieldCheck,
  Shield,
  ArrowRight,
  ExternalLink,
  Briefcase,
  Inbox,
  Clock,
  DollarSign,
  FileCheck2,
  FileText,
  MessageSquare,
  Bell,
  CheckCircle2,
  Bookmark,
  Mail,
  Layers,
  Calendar,
  Star,
  HelpCircle,
  Zap,
} from "lucide-react";
import { getFreelancerBidSummary } from "@/app/actions/bids";
import {
  isEligibleMarketplaceProject,
  applyEligibleProjectsFilter,
} from "@/lib/marketplace/projectEligibility";

export const metadata = {
  title: "Freelancer Dashboard | Workora",
};

export const dynamic = "force-dynamic";

export default async function FreelancerDashboardOverview() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch freelancer profile for the authenticated user using adminClient
  let { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!flProfile) {
    const { data: newProfile } = await adminClient
      .from("freelancer_profiles")
      .insert({
        user_id: user.id,
        full_name:
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          "Freelancer",
      })
      .select()
      .single();
    flProfile = newProfile;
  }

  const displayName =
    flProfile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Freelancer";

  // Calculate genuine profile completion score from authoritative persisted records
  let completionScore = flProfile?.profile_completion || 0;
  if (flProfile?.id) {
    const [skillsRes, expRes, eduRes, portRes] = await Promise.all([
      adminClient.from("freelancer_skills").select("id").eq("freelancer_id", flProfile.id),
      adminClient.from("work_experience").select("id").eq("freelancer_id", flProfile.id),
      adminClient.from("education").select("id").eq("freelancer_id", flProfile.id),
      adminClient.from("portfolios").select("id, title, skills, description").eq("freelancer_id", flProfile.id),
    ]);
    const computed = calculateFreelancerProfileCompletion(flProfile, {
      skills: skillsRes.data || [],
      experiences: expRes.data || [],
      education: eduRes.data || [],
      portfolio: (portRes.data || []).filter(isGenuinePortfolioProject),
      languages: Array.isArray(flProfile?.languages) ? flProfile.languages : [],
    }).score;
    completionScore = computed;

    // Persist to database if out of sync
    if (flProfile.profile_completion !== computed) {
      await adminClient
        .from("freelancer_profiles")
        .update({ profile_completion: computed })
        .eq("id", flProfile.id);
    }
  }

  // Authoritative identity verification status
  const isVerifiedPro = flProfile?.identity_verification_status === "verified";
  const isVerificationPending = ["pending", "in_review", "submitted"].includes(flProfile?.identity_verification_status);

  // Fetch proposals breakdown
  const { data: allProposals = [] } = flProfile?.id
    ? await adminClient
        .from("proposals")
        .select("id, status")
        .eq("freelancer_id", flProfile.id)
    : { data: [] };

  const proposalsList = allProposals || [];
  const pendingCount = proposalsList.filter((p: any) => p.status === "pending").length;
  const shortlistedCount = proposalsList.filter((p: any) => p.status === "shortlisted").length;
  const acceptedCount = proposalsList.filter((p: any) => p.status === "awarded").length;
  const activeProposalsCount = pendingCount + shortlistedCount;

  // Fetch contracts breakdown
  const { data: allContracts = [] } = flProfile?.id
    ? await adminClient
        .from("contracts")
        .select(`
          id,
          status,
          total_amount,
          currency,
          milestones (
            id,
            amount,
            status
          )
        `)
        .eq("freelancer_id", flProfile.id)
    : { data: [] };

  const contractsList = allContracts || [];
  const activeContractsCount = contractsList.filter(
    (c: any) => c.status === "active" || c.status === "in_progress"
  ).length;
  const completedContractsCount = contractsList.filter(
    (c: any) => c.status === "completed"
  ).length;

  // Calculate pending payments (milestones funded or under review)
  let pendingEscrow = 0;
  contractsList.forEach((c: any) => {
    (c.milestones || []).forEach((m: any) => {
      if (["funded", "in_progress", "submitted"].includes(m.status)) {
        pendingEscrow += Number(m.amount || 0) * 0.95;
      }
    });
  });

  // Financial balances
  const availableBalance = Number(flProfile?.available_balance || 0);
  const totalEarned = Number(flProfile?.total_earned || 0);
  const preferredCurrency = flProfile?.preferred_currency || "USD";

  // Bid Summary (Early Access Allowance & Membership)
  const { summary: bidSummary } = await getFreelancerBidSummary();
  const availableBids = bidSummary?.availableBids ?? 20;
  const monthlyAllowance = bidSummary?.monthlyAllowance ?? 6;

  // Real verified certificates for this user
  const { data: userCertificates = [] } = await adminClient
    .from("certificates")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("issued_at", { ascending: false });

  const verifiedCount = userCertificates.length;

  // Genuine active marketplace projects (strictly excluding test and demonstration listings)
  let projQuery = adminClient
    .from("projects")
    .select(`
      id,
      title,
      description,
      slug,
      budget_min,
      budget_max,
      currency,
      project_type,
      experience_level,
      status,
      visibility,
      client_id,
      created_at,
      proposal_count,
      client_profile:client_profiles(company_name, full_name, country, is_verified)
    `);

  projQuery = applyEligibleProjectsFilter(projQuery, { allowSamples: false })
    .order("created_at", { ascending: false })
    .limit(10);

  const { data: availableProjects = [] } = await projQuery;

  const projectsList = (availableProjects || [])
    .filter((p: any) => isEligibleMarketplaceProject(p, { allowSamples: false }))
    .slice(0, 5);

  // Recent notifications
  const { data: recentNotifs = [] } = await adminClient
    .from("notifications")
    .select("id, type, title, message, created_at, action_url")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(3);

  // Recent messages
  const { data: recentConvs = [] } = await adminClient
    .from("conversations")
    .select("id, participant_1, participant_2, last_message_preview, last_message_at")
    .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)
    .order("last_message_at", { ascending: false })
    .limit(3);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Welcome back, {displayName}
            </h1>
            {isVerifiedPro ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full">
                <ShieldCheck className="h-3 w-3 text-green-600" /> Verified Pro
              </span>
            ) : isVerificationPending ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                <Clock className="h-3 w-3 text-amber-600" /> Verification In Review
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 bg-gray-100 border border-gray-200 px-2.5 py-0.5 rounded-full">
                <Shield className="h-3 w-3 text-gray-500" /> Self-Attested
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Track active proposals, manage funded milestones, and complete technical assessments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/freelancer/saved-projects"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <Bookmark className="h-3.5 w-3.5 text-blue-700" /> Saved
          </Link>
          <Link
            href="/dashboard/freelancer/contracts"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <FileCheck2 className="h-3.5 w-3.5 text-green-700" /> Contracts ({activeContractsCount})
          </Link>
          <Link
            href="/dashboard/freelancer/projects"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer"
            style={{ backgroundColor: "#1B3A6B" }}
          >
            <Search className="h-3.5 w-3.5" /> Find Projects
          </Link>
        </div>
      </div>

      {/* Enterprise Workspace Quick Hub */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Link
          href="/dashboard/freelancer/bids"
          className="p-3 bg-white rounded-xl border border-gray-200 hover:border-[#1B3A6B] hover:shadow-xs transition-all flex items-center justify-between text-xs font-bold text-gray-800"
        >
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#1B3A6B]" />
            <span>Membership &amp; Bids</span>
          </div>
          <span className="text-[10px] bg-blue-50 text-[#1B3A6B] font-bold px-1.5 py-0.5 rounded-full border border-blue-200">
            {availableBids}
          </span>
        </Link>
        <Link
          href="/dashboard/freelancer/invitations"
          className="p-3 bg-white rounded-xl border border-gray-200 hover:border-[#1B3A6B] hover:shadow-xs transition-all flex items-center gap-2.5 text-xs font-bold text-gray-800"
        >
          <Mail className="h-4 w-4 text-[#1B3A6B]" />
          <span>Client Invitations</span>
        </Link>
        <Link
          href="/dashboard/freelancer/services"
          className="p-3 bg-white rounded-xl border border-gray-200 hover:border-[#1B3A6B] hover:shadow-xs transition-all flex items-center gap-2.5 text-xs font-bold text-gray-800"
        >
          <Layers className="h-4 w-4 text-purple-700" />
          <span>Services Marketplace</span>
        </Link>
        <Link
          href="/dashboard/freelancer/calendar"
          className="p-3 bg-white rounded-xl border border-gray-200 hover:border-[#1B3A6B] hover:shadow-xs transition-all flex items-center gap-2.5 text-xs font-bold text-gray-800"
        >
          <Calendar className="h-4 w-4 text-amber-700" />
          <span>Milestones Calendar</span>
        </Link>
        <Link
          href="/dashboard/freelancer/reputation"
          className="p-3 bg-white rounded-xl border border-gray-200 hover:border-[#1B3A6B] hover:shadow-xs transition-all flex items-center gap-2.5 text-xs font-bold text-gray-800"
        >
          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
          <span>Reputation &amp; Badges</span>
        </Link>
        <Link
          href="/dashboard/freelancer/support"
          className="p-3 bg-white rounded-xl border border-gray-200 hover:border-[#1B3A6B] hover:shadow-xs transition-all flex items-center gap-2.5 text-xs font-bold text-gray-800"
        >
          <HelpCircle className="h-4 w-4 text-emerald-700" />
          <span>Help &amp; Safety</span>
        </Link>
      </div>

      {/* Primary KPI Grid (7 metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        {/* Profile Strength */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Profile Strength
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-green-700">
              {completionScore}%
            </span>
            <span className="text-[10px] text-green-700 font-semibold">Active</span>
          </div>
          <Link
            href="/dashboard/freelancer/profile/edit"
            className="text-[11px] text-blue-700 hover:underline block mt-1"
          >
            Edit profile →
          </Link>
        </div>

        {/* Available Bids */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-4 shadow-xs">
          <span className="text-[11px] font-medium text-[#1B3A6B] block mb-1">
            Available Bids
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-[#1B3A6B]">
              {availableBids}
            </span>
            <span className="text-[10px] text-blue-600 font-semibold">
              ({monthlyAllowance}/mo)
            </span>
          </div>
          <Link
            href="/dashboard/freelancer/bids"
            className="text-[11px] text-blue-700 hover:underline block mt-1 font-semibold"
          >
            Manage bids →
          </Link>
        </div>

        {/* Active Proposals */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Proposals
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-blue-700">
              {activeProposalsCount}
            </span>
            <span className="text-[10px] text-gray-500">
              ({pendingCount} pending)
            </span>
          </div>
          <Link
            href="/dashboard/freelancer/proposals"
            className="text-[11px] text-blue-700 hover:underline block mt-1"
          >
            {acceptedCount > 0 ? `${acceptedCount} accepted • View` : "View submissions →"}
          </Link>
        </div>

        {/* Active Contracts */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Active Contracts
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-purple-700">
              {activeContractsCount}
            </span>
            <span className="text-[10px] text-gray-500">
              ({completedContractsCount} done)
            </span>
          </div>
          <Link
            href="/dashboard/freelancer/contracts"
            className="text-[11px] text-blue-700 hover:underline block mt-1"
          >
            Submit deliverables →
          </Link>
        </div>

        {/* Ledger Balance */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Available Balance
          </span>
          <span className="text-xl font-bold text-gray-900 block">
            ${availableBalance.toFixed(2)}
          </span>
          {availableBalance >= 20 ? (
            <Link
              href="/dashboard/freelancer/earnings"
              className="text-[11px] text-[#1A7A4A] hover:underline block mt-1 font-semibold"
            >
              Withdraw funds →
            </Link>
          ) : (
            <span className="text-[11px] text-gray-400 block mt-1">
              No withdrawable balance
            </span>
          )}
        </div>

        {/* Pending Escrow */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Pending Escrow
          </span>
          <span className="text-xl font-bold text-amber-700 block">
            ${pendingEscrow.toFixed(2)}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            Awaiting client release
          </span>
        </div>

        {/* Verified Credentials */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Assessments
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-[#1B3A6B]">{verifiedCount}</span>
            <span className="text-[10px] text-green-700 font-semibold">Timed Evaluation</span>
          </div>
          <Link
            href="/dashboard/freelancer/assessments"
            className="text-[11px] text-blue-700 hover:underline block mt-1"
          >
            Take test →
          </Link>
        </div>
      </div>

      {/* Verified Certificate Showcase */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
          <div>
            <h2 className="text-sm font-bold text-gray-900">
              Your Verified Skill Credentials
            </h2>
            <p className="text-xs text-gray-400">
              Independently verifiable proofs shared with prospective clients
            </p>
          </div>
          <Link
            href="/dashboard/freelancer/assessments"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            {verifiedCount > 0 ? "Take another test →" : "View catalog →"}
          </Link>
        </div>

        {verifiedCount === 0 ? (
          <div className="py-8 px-4 text-center rounded-lg bg-gray-50 border border-dashed border-gray-200 space-y-3">
            <div className="mx-auto w-10 h-10 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">
                No verified credentials yet
              </p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-0.5">
                Stand out to top enterprise clients and boost your proposal ranking by completing a timed skill evaluation.
              </p>
            </div>
            <Link
              href="/dashboard/freelancer/assessments"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              Browse Assessment Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {userCertificates.map((cert: any) => (
              <div
                key={cert.id}
                className="p-4 rounded-lg bg-green-50/60 border border-green-200 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-green-700 text-white flex items-center justify-center font-bold">
                    <Award className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-gray-900 block">
                      {cert.skill_name}
                    </span>
                    <span className="text-[11px] text-green-700 font-semibold">
                      {cert.score}% Score • {cert.achievement_level || "Verified Professional"}
                    </span>
                  </div>
                </div>
                <Link
                  href={`/verify/certificate/${cert.certificate_id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-2.5 py-1 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Verify <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Split Section: Recent Activity & Recent Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Notifications / Activity */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <Bell className="h-4 w-4 text-[#1B3A6B]" /> Recent Activity
              </h2>
              <Link
                href="/dashboard/freelancer/notifications"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                View all →
              </Link>
            </div>

            {recentNotifs.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-400">
                No recent activity recorded.
              </div>
            ) : (
              <div className="space-y-3">
                {recentNotifs.map((n: any) => (
                  <div key={n.id} className="text-xs p-2.5 rounded-lg bg-gray-50 border border-gray-100 space-y-0.5">
                    <div className="flex justify-between font-semibold text-gray-800">
                      <span>{n.title}</span>
                      <span className="text-[10px] text-gray-400 font-normal">
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-600 line-clamp-1">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-gray-100 mt-4">
            <Link
              href="/dashboard/freelancer/notifications"
              className="text-xs text-gray-600 hover:text-blue-700 font-medium block text-center"
            >
              Open Notification Center
            </Link>
          </div>
        </div>

        {/* Recent Messages */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-[#1B3A6B]" /> Recent Messages
              </h2>
              <Link
                href="/dashboard/freelancer/messages"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Open Inbox →
              </Link>
            </div>

            {recentConvs.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-400">
                No message threads yet. Submit a proposal to begin messaging clients.
              </div>
            ) : (
              <div className="space-y-3">
                {recentConvs.map((c: any) => (
                  <Link
                    key={c.id}
                    href="/dashboard/freelancer/messages"
                    className="block text-xs p-2.5 rounded-lg bg-gray-50 border border-gray-100 hover:border-blue-200 hover:bg-blue-50/50 transition-colors space-y-0.5"
                  >
                    <div className="flex justify-between font-semibold text-gray-800">
                      <span>Client Conversation</span>
                      <span className="text-[10px] text-gray-400 font-normal">
                        {new Date(c.last_message_at || Date.now()).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-600 line-clamp-1">
                      {c.last_message_preview || "Direct client engagement thread"}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-gray-100 mt-4">
            <Link
              href="/dashboard/freelancer/messages"
              className="text-xs text-gray-600 hover:text-blue-700 font-medium block text-center"
            >
              Go to Messaging Workspace
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Projects Feed */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
          <div>
            <h2 className="text-sm font-bold text-gray-900">
              Active Marketplace Opportunities
            </h2>
            <p className="text-xs text-gray-400">
              Live projects currently open for proposals
            </p>
          </div>
          <Link
            href="/dashboard/freelancer/projects"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Browse all →
          </Link>
        </div>

        {projectsList.length === 0 ? (
          <div className="py-8 text-center text-xs text-gray-500">
            No live projects in the marketplace currently.
          </div>
        ) : (
          <div className="space-y-3">
            {projectsList.map((p: any) => {
              const clientName =
                p.client_profile?.company_name ||
                p.client_profile?.full_name ||
                "Enterprise Client";

              const formattedBudget = p.budget_max
                ? `$${Number(p.budget_min || 0).toLocaleString()} - $${Number(p.budget_max).toLocaleString()} ${p.currency || "USD"}`
                : `$${Number(p.budget_min || 0).toLocaleString()} ${p.currency || "USD"}`;

              return (
                <div
                  key={p.id}
                  className="p-4 rounded-lg bg-gray-50 border border-gray-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="badge badge-green text-[10px]">
                        Open
                      </span>
                      <span className="text-xs text-gray-400">
                        {clientName}
                      </span>
                      {p.experience_level && (
                        <span className="text-[10px] text-gray-400 capitalize">
                          • {p.experience_level}
                        </span>
                      )}
                      <span className="text-[10px] text-gray-400">
                        • {p.proposal_count || 0} proposals
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 hover:text-blue-700 transition-colors">
                      <Link href={`/dashboard/freelancer/projects/${p.id}`}>{p.title}</Link>
                    </h3>
                  </div>

                  <div className="sm:text-right shrink-0 flex items-center sm:flex-col gap-2">
                    <span className="text-base font-bold text-gray-900">
                      {formattedBudget}
                    </span>
                    <Link
                      href={`/dashboard/freelancer/proposals/new?project=${p.id}`}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors"
                      style={{ backgroundColor: "#1B3A6B" }}
                    >
                      Submit Proposal
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
