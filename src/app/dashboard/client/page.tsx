import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import { parseHiringMetadata, calculateClientProfileCompletion } from "@/lib/client-utils";
import { formatCurrency, formatBudgetRange } from "@/lib/currency";
import {
  PlusCircle,
  Clock,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  FolderPlus,
  Inbox,
  Briefcase,
  FileCheck2,
  DollarSign,
  ListTodo,
  Star,
  Users,
  Building2,
  ExternalLink,
  AlertTriangle,
  Bookmark,
  Receipt,
  MessageSquare,
} from "lucide-react";

export const metadata = {
  title: "Client Workspace Overview",
  description: "Executive client portal dashboard for projects, proposals, contracts, milestones, and billing.",
};

export const dynamic = "force-dynamic";

export default async function ClientDashboardOverview() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/login?redirectTo=/dashboard/client");
  }

  const { clientProfile, user, adminClient } = clientData;
  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const preferredCurrency = hiringMeta.currency_preference || "USD";
  const clientId = clientProfile.id;
  const profileCompletion = calculateClientProfileCompletion(clientProfile, hiringMeta);

  // 1. Fetch projects owned by this authenticated client
  const { data: clientProjects = [] } = await adminClient
    .from("projects")
    .select(`
      id,
      title,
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

  const projectsList = clientProjects || [];
  const clientProjectIds = projectsList.map((p: any) => p.id);

  // 2. Fetch actual proposals for client projects
  let clientProposals: any[] = [];
  const proposalCountsByProjectId: Record<string, number> = {};

  if (clientProjectIds.length > 0) {
    const { data: props, error: propsErr } = await adminClient
      .from("proposals")
      .select(`
        id,
        project_id,
        freelancer_id,
        bid_amount,
        currency,
        delivery_days,
        cover_letter,
        status,
        submitted_at,
        project:projects(title),
        freelancer:freelancer_profiles(
          id,
          full_name,
          avatar_url,
          country,
          rating,
          professional_headline
        )
      `)
      .in("project_id", clientProjectIds)
      .order("submitted_at", { ascending: false })
      .limit(5);

    if (!propsErr && props) {
      clientProposals = props;
    }

    // Fetch actual proposals to compute accurate per-project counts
    const { data: allProjectProps } = await adminClient
      .from("proposals")
      .select("id, project_id")
      .in("project_id", clientProjectIds);

    (allProjectProps || []).forEach((p: any) => {
      if (p.project_id) {
        proposalCountsByProjectId[p.project_id] =
          (proposalCountsByProjectId[p.project_id] || 0) + 1;
      }
    });
  }

  // 3. Fetch contracts belonging to this client
  const { data: clientContracts = [] } = await adminClient
    .from("contracts")
    .select(`
      id,
      title,
      total_amount,
      currency,
      status,
      created_at,
      freelancer_profiles (
        full_name,
        avatar_url
      )
    `)
    .eq("client_id", clientId)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });

  const contractsList = clientContracts || [];
  const activeContracts = contractsList.filter((c: any) => c.status === "active");

  // 4. Fetch pending milestones awaiting review
  const contractIds = contractsList.map((c: any) => c.id);
  let pendingMilestones: any[] = [];
  if (contractIds.length > 0) {
    const { data: ms } = await adminClient
      .from("milestones")
      .select(`
        id,
        contract_id,
        title,
        amount,
        currency,
        status,
        submitted_at,
        contracts (
          id,
          title,
          freelancer_profiles (full_name)
        )
      `)
      .in("contract_id", contractIds)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false });

    pendingMilestones = ms || [];
  }

  // 5. Calculate KPI Metrics
  const activeProjectsCount = projectsList.filter((p: any) =>
    ["published", "receiving_proposals", "reviewing", "in_progress"].includes(p.status)
  ).length;

  const totalProposalsCount = Object.values(proposalCountsByProjectId).reduce(
    (sum, cnt) => sum + cnt,
    0
  );

  const totalSpent = Number(clientProfile.total_spent || 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#1B3A6B] to-[#0A2540] text-white flex items-center justify-center font-bold text-xl shadow-md shrink-0 overflow-hidden">
            {clientProfile.avatar_url ? (
              <img
                src={clientProfile.avatar_url}
                alt={clientProfile.company_name || clientProfile.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Building2 className="w-8 h-8" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                {clientProfile.company_name || clientProfile.full_name || "Client Portal"}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Verified Client
              </span>
            </div>
            <p className="text-xs text-gray-500">
              {clientProfile.industry || "Enterprise"} •{" "}
              {hiringMeta.city ? `${hiringMeta.city}, ` : ""}
              {clientProfile.country || "Global"} •{" "}
              Profile {profileCompletion.score}% Complete
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/freelancers"
            className="px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5 shadow-sm"
          >
            <Users className="w-4 h-4 text-[#1B3A6B]" />
            Find Talent
          </Link>
          <Link
            href="/dashboard/client/projects/new"
            className="px-4 py-2.5 bg-[#1B3A6B] text-white rounded-xl text-xs font-bold hover:bg-[#152e55] transition-colors inline-flex items-center gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Post a Project
          </Link>
        </div>
      </div>

      {/* Action Required Banner: Pending Milestone Deliverables */}
      {pendingMilestones.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
              <ListTodo className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                {pendingMilestones.length} Milestone Deliverable
                {pendingMilestones.length === 1 ? "" : "s"} Awaiting Your Sign-off
              </h3>
              <p className="text-xs text-gray-600">
                Freelancer deliverables are ready for inspection. Approve completed work here; payment is made directly outside WEYVORA.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/client/milestones"
            className="px-4 py-2 bg-[#1B3A6B] text-white rounded-xl text-xs font-bold hover:bg-[#152e55] transition-colors inline-flex items-center gap-1.5 shrink-0 shadow-sm"
          >
            Review Deliverables
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* 5 KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Active Projects
          </span>
          <span className="text-2xl font-black text-gray-900">
            {activeProjectsCount}
          </span>
          <span className="text-[11px] text-emerald-700 block mt-1">
            Accepting bids
          </span>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Total Proposals
          </span>
          <span className="text-2xl font-black text-blue-600">
            {totalProposalsCount}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            From verified talent
          </span>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Active Contracts
          </span>
          <span className="text-2xl font-black text-indigo-600">
            {activeContracts.length}
          </span>
          <span className="text-[11px] text-indigo-700 block mt-1">
            Engagements live
          </span>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Awaiting Review
          </span>
          <span className="text-2xl font-black text-gray-900">
            {pendingMilestones.length}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            Submitted deliverables
          </span>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm col-span-2 sm:col-span-1">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Early Access
          </span>
          <span className="text-2xl font-black text-emerald-600">Free</span>
          <span className="text-[11px] text-emerald-700 block mt-1">
            Direct pay outside WEYVORA
          </span>
        </div>
      </div>

      {/* Active Projects Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Active Project Listings
            </h2>
            <p className="text-xs text-gray-400">
              Projects published under your organization
            </p>
          </div>
          <Link
            href="/dashboard/client/projects"
            className="text-xs font-bold text-[#1B3A6B] hover:underline inline-flex items-center gap-1"
          >
            View all ({projectsList.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {projectsList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1B3A6B]">
              <FolderPlus className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-gray-900">
              No projects posted yet
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Post your first project and we will personally review it, match vetted freelancers, and contact you within 2 business days.
            </p>
            <div className="pt-2">
              <Link
                href="/dashboard/client/projects/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#1B3A6B] hover:bg-[#152e55] transition-colors"
              >
                <PlusCircle className="h-4 w-4" /> Post Your First Project
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70 text-gray-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-5 font-semibold">Project Title</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Budget</th>
                  <th className="py-3 px-4 font-semibold">Proposals</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {projectsList.map((proj: any) => {
                  const budgetFormatted = formatBudgetRange(
                    proj.budget_min,
                    proj.budget_max,
                    proj.currency || "USD",
                    preferredCurrency
                  );

                  return (
                    <tr
                      key={proj.id}
                      className="hover:bg-gray-50/60 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-bold text-gray-900 max-w-xs truncate">
                        <Link
                          href={`/dashboard/client/projects/${proj.id}`}
                          className="hover:text-[#1B3A6B] transition-colors"
                        >
                          {proj.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 capitalize">
                        {proj.project_type === "fixed" ? "Fixed Price" : "Hourly"}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-gray-900">
                        {budgetFormatted}
                      </td>
                      <td className="py-3.5 px-4">
                        {(() => {
                          const actualCount =
                            proposalCountsByProjectId[proj.id] ?? proj.proposal_count ?? 0;
                          return (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              {actualCount} {actualCount === 1 ? "proposal" : "proposals"}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-3.5 px-4">
                        {(() => {
                          const effectiveStatus =
                            proj.status === "paused" || proj.visibility === "paused"
                              ? "paused"
                              : proj.status;
                          const isPaused = effectiveStatus === "paused";
                          const isPublished =
                            effectiveStatus === "published" || effectiveStatus === "receiving_proposals";

                          return (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                                isPublished
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : isPaused
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-gray-50 text-gray-700 border-gray-200"
                              }`}
                            >
                              {effectiveStatus.replace("_", " ")}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-3.5 px-5 text-right space-x-2">
                        <Link
                          href={`/dashboard/client/projects/${proj.id}/proposals`}
                          className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold text-[#1B3A6B] bg-blue-50 hover:bg-blue-100 transition-colors"
                        >
                          Proposals
                        </Link>
                        <Link
                          href={`/dashboard/client/projects/${proj.id}`}
                          className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 transition-colors"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2-Column: Candidate Proposals & Quick Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Candidate Proposals (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Recent Candidate Proposals
              </h2>
              <p className="text-xs text-gray-400">
                Proposals submitted by specialists for your projects
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Verified Credentials
            </span>
          </div>

          {clientProposals.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <div className="mx-auto w-10 h-10 rounded-full bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-400">
                <Inbox className="h-5 w-5" />
              </div>
              <h3 className="text-xs font-semibold text-gray-700">
                No proposals received yet
              </h3>
              <p className="text-[11px] text-gray-400 max-w-sm mx-auto">
                After you post a project, our team reviews your brief and connects matching freelancers. Proposals you receive will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {clientProposals.map((prop: any) => {
                const freelancerName =
                  prop.freelancer?.full_name || "Verified Freelancer";
                const projectTitle = prop.project?.title || "Your Project";
                const submittedDate = prop.submitted_at
                  ? new Date(prop.submitted_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Recently";

                const statusVariant =
                  prop.status === "awarded"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : prop.status === "shortlisted"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : prop.status === "rejected"
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-amber-50 text-amber-700 border-amber-200";

                return (
                  <div
                    key={prop.id}
                    className="p-4 rounded-xl bg-gray-50/80 border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs hover:border-gray-300 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-gray-900">
                          {freelancerName}
                        </span>
                        <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                          ★ {prop.freelancer?.rating ? Number(prop.freelancer.rating).toFixed(1) : "5.0"}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {prop.freelancer?.country || "Global"}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusVariant}`}>
                          {prop.status || "pending"}
                        </span>
                      </div>
                      <p className="text-gray-700 font-semibold">{projectTitle}</p>
                      <div className="flex items-center gap-3 text-gray-400 text-[11px]">
                        <span>Delivery: {prop.delivery_days} days</span>
                        <span>•</span>
                        <span>Submitted on {submittedDate}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-base font-black text-gray-900">
                        {formatCurrency(prop.bid_amount, preferredCurrency, {
                          fromCurrency: prop.currency || "USD",
                        })}
                      </span>
                      <Link
                        href={`/dashboard/client/proposals/${prop.id}`}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#1B3A6B] hover:bg-[#152e55] transition-colors shadow-sm"
                      >
                        Review Proposal
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Hub Cards (1 Col) */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Workspace Quick Links
            </h3>

            <div className="space-y-2 text-xs">
              <Link
                href="/dashboard/client/contracts"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
              >
                <div className="flex items-center gap-2.5 font-bold text-gray-800">
                  <FileCheck2 className="w-4 h-4 text-[#1B3A6B]" />
                  <span>Contracts & Agreements</span>
                </div>
                <span className="font-semibold text-gray-400">
                  {contractsList.length}
                </span>
              </Link>

              <Link
                href="/dashboard/client/saved-talent"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
              >
                <div className="flex items-center gap-2.5 font-bold text-gray-800">
                  <Bookmark className="w-4 h-4 text-purple-600" />
                  <span>Saved Talent Bookmarks</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
              </Link>

              <Link
                href="/dashboard/client/milestones"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
              >
                <div className="flex items-center gap-2.5 font-bold text-gray-800">
                  <ListTodo className="w-4 h-4 text-emerald-600" />
                  <span>Milestones &amp; Work Approval</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
              </Link>

              <Link
                href="/dashboard/client/messages"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
              >
                <div className="flex items-center gap-2.5 font-bold text-gray-800">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  <span>Direct Messages</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
              </Link>

              <Link
                href="/dashboard/client/reviews"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
              >
                <div className="flex items-center gap-2.5 font-bold text-gray-800">
                  <Star className="w-4 h-4 text-amber-600" />
                  <span>Reviews &amp; Ratings</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
              </Link>
            </div>
          </div>

          {/* Company Profile Quick Card */}
          <div className="bg-gradient-to-br from-[#1B3A6B] to-[#0A2540] rounded-2xl p-6 text-white shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
                Company Profile
              </span>
              <span
                className={`text-xs font-bold ${
                  profileCompletion.isReady ? "text-emerald-300" : "text-amber-300"
                }`}
              >
                {profileCompletion.score}% {profileCompletion.isReady ? "Ready" : "Completed"}
              </span>
            </div>
            {/* Dynamic progress bar */}
            <div className="w-full bg-blue-950/60 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  profileCompletion.isReady ? "bg-emerald-400" : "bg-amber-400"
                }`}
                style={{ width: `${profileCompletion.score}%` }}
              />
            </div>
            <h4 className="text-lg font-bold">
              {clientProfile.company_name || clientProfile.full_name || "Client Organization"}
            </h4>
            <p className="text-xs text-blue-100 leading-relaxed line-clamp-2">
              {clientProfile.company_description ||
                "Add your organization mission and deliverables to stand out to verified talent."}
            </p>
            <div className="pt-2">
              <Link
                href="/dashboard/client/profile"
                className="w-full py-2 px-3 bg-white text-[#1B3A6B] rounded-xl text-xs font-bold hover:bg-blue-50 transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                Manage Company Profile
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
