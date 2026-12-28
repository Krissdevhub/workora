import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  Clock,
  DollarSign,
  ChevronLeft,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Layers,
  Sparkles,
  Bookmark,
  Calendar,
  Send,
  Lock,
  UserCheck,
  Info,
  FileText,
  Check,
  Globe,
  Tag,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import {
  isSampleProject,
  isTestProject,
  isEligibleMarketplaceProject,
  cleanProjectDescription,
} from "@/lib/marketplace/projectEligibility";
import { SaveProjectButton } from "@/components/freelancer/SaveProjectButton";
import { getCurrencySymbol } from "@/lib/currency";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export const dynamic = "force-dynamic";

function formatDate(dateString?: string | null): string {
  if (!dateString) return "Not specified";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "Not specified";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatStatus(status: string): { label: string; bg: string; text: string; border: string } {
  switch (status?.toLowerCase()) {
    case "published":
    case "receiving_proposals":
      return { label: "Open for Proposals", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" };
    case "under_review":
    case "in_review":
      return { label: "Under Client Review", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" };
    case "awarded":
    case "in_progress":
      return { label: "Contract Awarded", bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" };
    case "completed":
      return { label: "Completed", bg: "bg-gray-100", text: "text-gray-700", border: "border-gray-200" };
    case "closed":
    case "cancelled":
      return { label: "Closed", bg: "bg-red-50", text: "text-red-700", border: "border-red-200" };
    default:
      return { label: status || "Published", bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" };
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const adminClient = (await createAdminClient()) as any;
  const { data: project } = await adminClient
    .from("projects")
    .select("title")
    .eq("id", id)
    .maybeSingle();

  return {
    title: project ? `${project.title} | WEYVORA Projects` : "Project Details | WEYVORA",
  };
}

export default async function FreelancerProjectDetailPage({ params }: PageProps) {
  const { id: projectId } = await params;
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  // 1. Authenticate user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?redirectTo=/dashboard/freelancer/projects/${projectId}`);
  }

  // 2. Fetch project with category and client profile
  const { data: project, error: projectError } = await adminClient
    .from("projects")
    .select(`
      id,
      title,
      description,
      budget_min,
      budget_max,
      currency,
      project_type,
      experience_level,
      status,
      visibility,
      slug,
      deadline,
      freelancers_required,
      proposal_count,
      created_at,
      published_at,
      client_id,
      category:categories(name, slug),
      client_profile:client_id (
        id,
        company_name,
        full_name,
        country,
        is_verified,
        business_verification_status,
        total_projects_posted,
        industry,
        company_size,
        created_at
      )
    `)
    .eq("id", projectId)
    .maybeSingle();

  // Strict marketplace eligibility check: Exclude test, draft, archived, or unauthorized projects
  const isEligible = isEligibleMarketplaceProject(project, {
    allowSamples: process.env.NODE_ENV !== "production",
  });

  if (projectError || !project || !isEligible) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">Project Not Found</h1>
        <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
          The project you are looking for does not exist, may have been closed, or is not available in the public marketplace.
        </p>
        <div className="pt-2">
          <Link
            href="/dashboard/freelancer/projects"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition-all shadow-xs"
            style={{ backgroundColor: "#1B3A6B" }}
          >
            <ChevronLeft className="h-4 w-4" /> Back to Project Marketplace
          </Link>
        </div>
      </div>
    );
  }

  // 3. Fetch project skills
  const { data: projectSkills = [] } = await adminClient
    .from("project_skills")
    .select("skills(id, name)")
    .eq("project_id", project.id);

  const skillsList: string[] = projectSkills
    .map((ps: any) => ps.skills?.name)
    .filter(Boolean);

  // 4. Fetch actual proposal count from authoritative proposals table
  const { count: authoritativeProposalCount } = await adminClient
    .from("proposals")
    .select("id", { count: "exact", head: true })
    .eq("project_id", project.id);

  const verifiedProposalCount = authoritativeProposalCount ?? project.proposal_count ?? 0;

  // 5. Fetch freelancer profile for current user to detect existing proposal & bookmark status
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  let existingProposal: {
    id: string;
    status: string;
    submitted_at: string;
    bid_amount: number;
    currency: string;
    delivery_days: number;
  } | null = null;
  let isSaved = false;

  if (flProfile?.id) {
    const [proposalRes, saveRes] = await Promise.all([
      adminClient
        .from("proposals")
        .select("id, status, submitted_at, bid_amount, currency, delivery_days")
        .eq("project_id", project.id)
        .eq("freelancer_id", flProfile.id)
        .neq("status", "withdrawn")
        .maybeSingle(),
      adminClient
        .from("saved_projects")
        .select("id")
        .eq("freelancer_id", flProfile.id)
        .eq("project_id", project.id)
        .maybeSingle(),
    ]);

    existingProposal = proposalRes.data;
    isSaved = Boolean(saveRes.data);
  }

  // 6. Fetch total legitimate projects posted by this client
  let clientTotalProjects = project.client_profile?.total_projects_posted || 0;
  if (project.client_id) {
    const { count: realClientProjCount } = await adminClient
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("client_id", project.client_id);
    if (realClientProjCount !== null) {
      clientTotalProjects = realClientProjCount;
    }
  }

  // 7. Determine status, sample flag, and proposal submission eligibility
  const isSample = isSampleProject(project);
  const isOpen = ["published", "receiving_proposals"].includes(project.status);
  const statusMeta = formatStatus(project.status);

  // 8. Client profile details (Strict Privacy Protection - No email, phone, or raw auth IDs)
  const clientName =
    project.client_profile?.company_name ||
    project.client_profile?.full_name ||
    "Confidential Client";
  const clientCountry = project.client_profile?.country?.trim() || null;
  const isClientVerified =
    Boolean(project.client_profile?.is_verified) ||
    project.client_profile?.business_verification_status === "verified";
  const clientMemberSince = formatDate(project.client_profile?.created_at);

  // 9. Format budget
  const currency = project.currency || "USD";
  const isHourly = project.project_type === "hourly";
  const projectSymbol = getCurrencySymbol(currency);
  let budgetDisplay = "Budget not specified";
  if (project.budget_min && project.budget_max) {
    budgetDisplay = `${projectSymbol}${Number(project.budget_min).toLocaleString()} - ${projectSymbol}${Number(project.budget_max).toLocaleString()} ${currency}${isHourly ? "/hr" : ""}`;
  } else if (project.budget_min) {
    budgetDisplay = `From ${projectSymbol}${Number(project.budget_min).toLocaleString()} ${currency}${isHourly ? "/hr" : ""}`;
  } else if (project.budget_max) {
    budgetDisplay = `Up to ${projectSymbol}${Number(project.budget_max).toLocaleString()} ${currency}${isHourly ? "/hr" : ""}`;
  }

  const postedDate = formatDate(project.published_at || project.created_at);
  const deadlineText = project.deadline
    ? formatDate(project.deadline)
    : "Flexible / Open-ended (No hard deadline specified)";

  const proposalSymbol = existingProposal ? getCurrencySymbol(existingProposal.currency || "USD") : "$";
  const proposalBidDisplay = existingProposal
    ? `${proposalSymbol}${Number(existingProposal.bid_amount).toLocaleString()} ${existingProposal.currency || "USD"}${isHourly ? "/hr" : ""}`
    : "";
  const proposalDurationDisplay = existingProposal
    ? isHourly
      ? `Estimated Engagement: ${existingProposal.delivery_days} ${existingProposal.delivery_days === 1 ? "day" : "days"}`
      : `Proposed Delivery: ${existingProposal.delivery_days} ${existingProposal.delivery_days === 1 ? "day" : "days"}`
    : "";

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Navigation & Status Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/freelancer/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#1B3A6B] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Project Marketplace
        </Link>
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
          >
            {statusMeta.label}
          </span>
        </div>
      </div>

      {/* Early Access Demonstration Listing Alert (Dev/Staging Only) */}
      {isSample && process.env.NODE_ENV !== "production" && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900 shadow-xs">
          <Sparkles className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold text-amber-900 block text-xs">
              Early Access Demonstration Listing
            </span>
            <p className="text-amber-800 leading-relaxed text-[11px]">
              This project is a representative demonstration of marketplace requirements across technical disciplines. It is badged as a sample project and cannot receive live financial bids.
            </p>
          </div>
        </div>
      )}

      {/* Existing Proposal Notification Banner */}
      {existingProposal && (
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-start justify-between gap-4 text-xs shadow-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-4 w-4 text-[#1B3A6B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-blue-950 block text-xs">
                Proposal Already Submitted
              </span>
              <p className="text-blue-900 leading-relaxed text-[11px]">
                You submitted a proposal for this project on{" "}
                <strong>{formatDate(existingProposal.submitted_at)}</strong> with a bid of{" "}
                <strong>{proposalBidDisplay}</strong> ({proposalDurationDisplay}). Current status:{" "}
                <span className="capitalize font-semibold text-[#1B3A6B]">
                  {existingProposal.status || "Pending"}
                </span>
                .
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/freelancer/proposals"
            className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-blue-300 text-[#1B3A6B] hover:bg-blue-50 transition-colors shadow-2xs"
          >
            View Proposals
          </Link>
        </div>
      )}

      {/* Main Project Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-gray-100">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-blue text-[11px] font-semibold">
                {project.category?.name || "General"}
              </span>
              <span className="badge badge-gray text-[11px] font-medium capitalize">
                {isHourly ? "Hourly Rate" : "Fixed Price"}
              </span>
              <span className="badge badge-gray text-[11px] font-medium capitalize">
                {project.experience_level ? `${project.experience_level} Level` : "All Experience Levels"}
              </span>
              {isSample && process.env.NODE_ENV !== "production" && (
                <span className="badge text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  Demonstration Listing
                </span>
              )}
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Posted {postedDate}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 leading-snug">
              {project.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
              <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-gray-500" />
                {clientName}
                {isClientVerified ? (
                  <span
                    title="Verified Client Organization"
                    className="inline-flex items-center text-green-600"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                ) : (
                  <span className="text-[10px] text-gray-400 font-normal">(Self-Attested)</span>
                )}
              </span>
              <span>•</span>
              <span>{clientCountry ? clientCountry : "Location not disclosed"}</span>
              <span>•</span>
              <span className="font-medium text-gray-700">
                {verifiedProposalCount} proposal{verifiedProposalCount === 1 ? "" : "s"} submitted
              </span>
              {project.freelancers_required && project.freelancers_required > 1 && (
                <>
                  <span>•</span>
                  <span className="text-blue-700 font-medium">
                    {project.freelancers_required} freelancers needed
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Pricing & CTA Column */}
          <div className="sm:text-right shrink-0 flex flex-col items-start sm:items-end gap-3 bg-gray-50 sm:bg-transparent p-4 sm:p-0 rounded-xl border sm:border-0 border-gray-100">
            <div>
              <span className="text-2xl font-black text-gray-900 block tracking-tight">
                {budgetDisplay}
              </span>
              <span className="text-[11px] text-gray-500 font-medium">
                {isHourly ? "Estimated Hourly Engagement" : "Milestone Escrow Budget"}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1 w-full sm:w-auto">
              <SaveProjectButton projectId={project.id} initialSaved={isSaved} />

              {isSample ? (
                <button
                  disabled
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
                >
                  Demonstration Listing
                </button>
              ) : existingProposal ? (
                <Link
                  href="/dashboard/freelancer/proposals"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#1B3A6B] bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors shadow-2xs"
                >
                  <FileText className="h-3.5 w-3.5" /> View Submitted Proposal
                </Link>
              ) : isOpen ? (
                <Link
                  href={`/dashboard/freelancer/proposals/new?project=${project.id}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition-all shadow-xs hover:opacity-95 cursor-pointer"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  <Send className="h-3.5 w-3.5" /> Submit Proposal
                </Link>
              ) : (
                <button
                  disabled
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
                >
                  Proposals Closed
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Project Scope & Description */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#1B3A6B]" />
            Project Scope of Work &amp; Specifications
          </h2>
          <div className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line bg-gray-50/50 p-4 rounded-xl border border-gray-100">
            {cleanProjectDescription(project.description)}
          </div>
        </div>

        {/* Structured Project Attributes Grid */}
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#1B3A6B]" />
            Key Project Attributes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wide block">
                Engagement Model
              </span>
              <span className="text-xs font-bold text-gray-900 capitalize">
                {isHourly ? "Hourly Engagement" : "Fixed-Price Milestone"}
              </span>
              <p className="text-[11px] text-gray-400">
                {isHourly ? "Time logged via WEYVORA tracker" : "Deliverables tied to escrow releases"}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wide block">
                Required Experience
              </span>
              <span className="text-xs font-bold text-gray-900 capitalize">
                {project.experience_level || "Not specified"}
              </span>
              <p className="text-[11px] text-gray-400">
                {project.experience_level === "expert"
                  ? "Demonstrated enterprise track record required"
                  : project.experience_level === "intermediate"
                  ? "Proven commercial project experience"
                  : "Entry to early career professionals welcome"}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wide block">
                Target Timeline &amp; Deadline
              </span>
              <span className="text-xs font-bold text-gray-900">
                {deadlineText}
              </span>
              <p className="text-[11px] text-gray-400">
                {project.deadline ? "Hard client target date" : "Schedule established in proposal"}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wide block">
                Deliverables Scope
              </span>
              <span className="text-xs font-bold text-gray-900">
                As detailed in project brief
              </span>
              <p className="text-[11px] text-gray-400">
                Formal acceptance required for each milestone
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wide block">
                Marketplace Competition
              </span>
              <span className="text-xs font-bold text-gray-900">
                {verifiedProposalCount} proposal{verifiedProposalCount === 1 ? "" : "s"} submitted
              </span>
              <p className="text-[11px] text-gray-400">
                {verifiedProposalCount < 5 ? "Low competition — high visibility" : "Active proposal review"}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wide block">
                Freelancers Required
              </span>
              <span className="text-xs font-bold text-gray-900">
                {project.freelancers_required || 1} opening{(project.freelancers_required || 1) > 1 ? "s" : ""}
              </span>
              <p className="text-[11px] text-gray-400">
                Individual contract awarded per opening
              </p>
            </div>
          </div>
        </div>

        {/* Required Skills & Technologies */}
        <div className="space-y-3 pt-4 border-t border-gray-100">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-[#1B3A6B]" />
            Required Skills &amp; Technologies ({skillsList.length})
          </h2>
          {skillsList.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {skillsList.map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200 hover:border-gray-300 transition-colors"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500 italic bg-gray-50 p-3 rounded-lg border border-gray-100">
              No specific technical skills tagged by the hiring client. Relevant experience matching the project description will be evaluated during proposal review.
            </p>
          )}
        </div>

        {/* Client Profile Card & Escrow Financial Transparency Grid */}
        <div className="pt-6 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Legitimate Client Profile Card */}
          <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-900 text-xs flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-[#1B3A6B]" />
                Hiring Organization Information
              </span>
              {isClientVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-50 text-green-700 border border-green-200">
                  <CheckCircle2 className="h-3 w-3" /> Verified Client
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                  Self-Attested Account
                </span>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-gray-700 pb-1.5 border-b border-gray-200/60">
                <span className="text-gray-500">Organization Name:</span>
                <span className="font-bold text-gray-900">{clientName}</span>
              </div>

              <div className="flex items-center justify-between text-gray-700 pb-1.5 border-b border-gray-200/60">
                <span className="text-gray-500">Location:</span>
                <span className="font-medium">
                  {clientCountry ? clientCountry : "Not disclosed by client"}
                </span>
              </div>

              <div className="flex items-center justify-between text-gray-700 pb-1.5 border-b border-gray-200/60">
                <span className="text-gray-500">Projects Posted:</span>
                <span className="font-medium text-gray-900">
                  {clientTotalProjects} project{clientTotalProjects === 1 ? "" : "s"}
                </span>
              </div>

              <div className="flex items-center justify-between text-gray-700 pb-1.5 border-b border-gray-200/60">
                <span className="text-gray-500">Member On WEYVORA:</span>
                <span className="font-medium">{clientMemberSince}</span>
              </div>

              {project.client_profile?.industry && (
                <div className="flex items-center justify-between text-gray-700 pb-1.5 border-b border-gray-200/60">
                  <span className="text-gray-500">Industry:</span>
                  <span className="font-medium">{project.client_profile.industry}</span>
                </div>
              )}

              {project.client_profile?.company_size && (
                <div className="flex items-center justify-between text-gray-700 pb-1.5 border-b border-gray-200/60">
                  <span className="text-gray-500">Company Size:</span>
                  <span className="font-medium">{project.client_profile.company_size}</span>
                </div>
              )}
            </div>

            <div className="pt-1 text-[11px] text-gray-500 flex items-start gap-1.5">
              <Lock className="h-3.5 w-3.5 text-gray-400 shrink-0 mt-0.5" />
              <span>
                Client direct email and phone numbers are strictly protected by WEYVORA privacy controls until milestone agreement execution.
              </span>
            </div>
          </div>

          {/* Audited Escrow & Payment Protection Transparency Card */}
          <div className="p-5 rounded-2xl bg-blue-50/40 border border-blue-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1B3A6B] text-xs flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#1B3A6B]" />
                Escrow &amp; Payment Settlement
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Sandbox / Pilot Gateway
              </span>
            </div>

            <div className="space-y-2 text-xs text-blue-950">
              <div className="flex items-center justify-between pb-1.5 border-b border-blue-100">
                <span className="text-blue-700">Accounting Rail:</span>
                <span className="font-semibold text-blue-900">WEYVORA Milestone Ledger</span>
              </div>

              <div className="flex items-center justify-between pb-1.5 border-b border-blue-100">
                <span className="text-blue-700">External Gateway:</span>
                <span className="font-medium text-amber-900">Stripe Connect (Pilot Configuration)</span>
              </div>

              <div className="flex items-center justify-between pb-1.5 border-b border-blue-100">
                <span className="text-blue-700">Milestone Release:</span>
                <span className="font-medium">Client Acceptance Required</span>
              </div>

              <div className="flex items-center justify-between pb-1.5 border-b border-blue-100">
                <span className="text-blue-700">Platform Service Fee:</span>
                <span className="font-bold text-blue-900">Flat 5% upon milestone release</span>
              </div>
            </div>

            <div className="pt-1 text-[11px] text-blue-800 leading-relaxed bg-white/70 p-2.5 rounded-lg border border-blue-100">
              <strong>Transparency Disclosure:</strong> Milestone payments are held on the WEYVORA platform accounting ledger. Automatic external card payouts are undergoing sandbox certification before production gateway activation.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
