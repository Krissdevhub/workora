import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { parseHiringMetadata } from "@/lib/client-utils";
import { formatCurrency, formatBudgetRange } from "@/lib/currency";
import {
  ChevronLeft,
  Briefcase,
  DollarSign,
  Calendar,
  Layers,
  Sparkles,
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldAlert,
  Send,
  MessageSquare,
  PlusCircle,
  ArrowRight,
  UserCheck,
  Edit3,
  Activity,
} from "lucide-react";

export const metadata = {
  title: "Project Details | WEYVORA Client",
};

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ClientProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { id } = await params;
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Validate UUID format
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  if (!isUuid) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/dashboard/client/projects"
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
        >
          <ChevronLeft className="h-4 w-4" /> Back to My Projects
        </Link>
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1A1915]">Invalid Project ID</h1>
          <p className="text-xs text-[#7A7670] max-w-md mx-auto">
            The requested project identifier &quot;{id}&quot; is not in a valid format.
          </p>
          <Link href="/dashboard/client/projects">
            <Button variant="outline" size="sm">
              Return to My Projects
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // 2. Fetch authenticated client profile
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
        full_name:
          user.user_metadata?.full_name || user.email?.split("@")[0] || "Client",
      })
      .select("id, hiring_requirements")
      .single();
    clientProfile = newProfile;
  }

  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const preferredCurrency = hiringMeta.currency_preference || "USD";

  // 3. Fetch project by ID from database
  const { data: project, error: projErr } = await adminClient
    .from("projects")
    .select(`
      id,
      client_id,
      title,
      description,
      status,
      project_type,
      budget_min,
      budget_max,
      currency,
      experience_level,
      deadline,
      visibility,
      freelancers_required,
      proposal_count,
      created_at,
      published_at,
      category_id
    `)
    .eq("id", id)
    .maybeSingle();

  // 4. Handle 404 Not Found
  if (!project || projErr) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/dashboard/client/projects"
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
        >
          <ChevronLeft className="h-4 w-4" /> Back to My Projects
        </Link>
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1A1915]">Project Not Found</h1>
          <p className="text-xs text-[#7A7670] max-w-md mx-auto">
            No project listing was found with ID &quot;{id}&quot;. It may have been
            removed or does not exist.
          </p>
          <Link href="/dashboard/client/projects">
            <Button variant="primary" size="sm">
              Back to My Projects
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // 5. Handle 403 Forbidden Access (Ownership Verification)
  if (project.client_id !== clientProfile?.id) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/dashboard/client/projects"
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
        >
          <ChevronLeft className="h-4 w-4" /> Back to My Projects
        </Link>
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1A1915]">Access Denied (403 Forbidden)</h1>
          <p className="text-xs text-[#7A7670] max-w-md mx-auto">
            You do not have permission to view or manage this project listing. This project
            belongs to another client account.
          </p>
          <Link href="/dashboard/client/projects">
            <Button variant="outline" size="sm">
              Return to My Projects
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // 6. Fetch Category
  let categoryName = "Web Development";
  if (project.category_id) {
    const { data: cat } = await adminClient
      .from("categories")
      .select("name")
      .eq("id", project.category_id)
      .maybeSingle();
    if (cat?.name) categoryName = cat.name;
  }

  // 7. Fetch Required Skills
  const { data: skillRows } = await adminClient
    .from("project_skills")
    .select("skills(name)")
    .eq("project_id", project.id);
  const skills = (skillRows || []).map((s: any) => s.skills?.name).filter(Boolean);

  // 8. Fetch Associated Invitations
  const { data: invRows } = await adminClient
    .from("invitations")
    .select(`
      id,
      freelancer_id,
      status,
      message,
      created_at
    `)
    .eq("project_id", project.id)
    .order("created_at", { ascending: false });

  const invitations = [];
  for (const inv of invRows || []) {
    const { data: fp } = await adminClient
      .from("freelancer_profiles")
      .select("id, user_id, full_name, avatar_url, professional_headline, hourly_rate")
      .eq("id", inv.freelancer_id)
      .maybeSingle();
    invitations.push({
      ...inv,
      freelancer: fp,
    });
  }

  // 9. Fetch Proposals Count & Summary
  const { data: proposalRows } = await adminClient
    .from("proposals")
    .select(`
      id,
      freelancer_id,
      bid_amount,
      currency,
      status,
      submitted_at
    `)
    .eq("project_id", project.id)
    .order("submitted_at", { ascending: false });

  const totalProposals = proposalRows?.length ?? project.proposal_count ?? 0;

  const formattedBudget = formatBudgetRange(
    project.budget_min,
    project.budget_max,
    project.currency || "USD",
    preferredCurrency
  );

  const postedDate = new Date(project.created_at).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const deadlineFormatted = project.deadline
    ? new Date(project.deadline).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Flexible / Milestone-driven";

  const experienceLabels: Record<string, string> = {
    entry: "Entry Level (Junior Specialist)",
    intermediate: "Intermediate (Standard Professional)",
    expert: "Expert / Staff Specialist",
  };

  const effectiveStatus =
    project.status === "paused" || project.visibility === "paused"
      ? "paused"
      : project.status;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          id="back-to-my-projects-link"
          href="/dashboard/client/projects"
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1.5"
        >
          <ChevronLeft className="h-4 w-4" /> Back to My Projects
        </Link>

        <div className="flex items-center gap-2">
          <Link href={`/dashboard/client/projects/${project.id}/edit`}>
            <Button variant="outline" size="sm" className="flex items-center gap-1.5">
              <Edit3 className="h-3.5 w-3.5" />
              Edit Scope
            </Button>
          </Link>

          <Link href={`/dashboard/client/projects/${project.id}/proposals`}>
            <Button
              id="view-proposals-header-btn"
              variant="primary"
              size="sm"
              className="flex items-center gap-1.5"
            >
              <Briefcase className="h-3.5 w-3.5" />
              Review Proposals ({totalProposals})
            </Button>
          </Link>

          <Link href="/freelancers">
            <Button variant="outline" size="sm" className="flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5" />
              Invite Talent
            </Button>
          </Link>
        </div>
      </div>

      {effectiveStatus === "paused" && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>Project Paused:</strong> This listing is currently paused and hidden from marketplace searches. Freelancers cannot submit new proposals.
            </span>
          </div>
          <Link href={`/dashboard/client/projects/${project.id}/edit`}>
            <Button variant="outline" size="sm" className="bg-white text-xs border-amber-300 hover:bg-amber-100 shrink-0">
              Resume Project
            </Button>
          </Link>
        </div>
      )}

      {/* Main Project Header Card */}
      <div className="card p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              effectiveStatus === "published" || effectiveStatus === "receiving_proposals"
                ? "green"
                : effectiveStatus === "paused"
                ? "amber"
                : "neutral"
            }
            size="sm"
            className="capitalize font-bold text-xs px-2.5 py-0.5"
          >
            {effectiveStatus.replace("_", " ")}
          </Badge>

          <Badge variant="neutral" size="sm" className="capitalize text-xs">
            {project.project_type === "fixed" ? "Fixed Price Milestones" : "Hourly Billing"}
          </Badge>

          <Badge
            variant="outline"
            size="sm"
            className="text-xs bg-[#F7F6F3] text-[#57534E] border-[#E5E3DC]"
          >
            {categoryName}
          </Badge>

          <span className="text-xs text-[#7A7670] ml-auto">
            Posted on {postedDate}
          </span>
        </div>

        <h1
          id="project-detail-title"
          className="text-2xl font-bold tracking-tight text-[#1A1915]"
        >
          {project.title}
        </h1>

        {/* Project Parameters Metric Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E5E3DC]">
          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E5E3DC]">
            <span className="text-[11px] font-semibold text-[#7A7670] uppercase tracking-wide block mb-1">
              Budget Range
            </span>
            <span
              id="project-detail-budget"
              className="text-base font-bold text-[#1A1915] block"
            >
              {formattedBudget}
            </span>
            <span className="text-[10px] text-[#7A7670]">
              {project.project_type === "fixed" ? "Escrow Milestones" : "Hourly Rate"}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E5E3DC]">
            <span className="text-[11px] font-semibold text-[#7A7670] uppercase tracking-wide block mb-1">
              Experience Level
            </span>
            <span
              id="project-detail-experience"
              className="text-xs font-bold text-[#1A1915] block capitalize"
            >
              {project.experience_level}
            </span>
            <span className="text-[10px] text-[#7A7670]">
              {experienceLabels[project.experience_level] || "Standard"}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E5E3DC]">
            <span className="text-[11px] font-semibold text-[#7A7670] uppercase tracking-wide block mb-1">
              Target Deadline
            </span>
            <span
              id="project-detail-deadline"
              className="text-xs font-bold text-[#1A1915] block"
            >
              {deadlineFormatted}
            </span>
            <span className="text-[10px] text-[#7A7670]">
              Project Milestone Target
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E5E3DC]">
            <span className="text-[11px] font-semibold text-[#7A7670] uppercase tracking-wide block mb-1">
              Required Talent
            </span>
            <span className="text-base font-bold text-[#1A1915] block">
              {project.freelancers_required || 1} Specialist(s)
            </span>
            <span className="text-[10px] text-[#7A7670]">
              {totalProposals} proposal(s) received
            </span>
          </div>
        </div>
      </div>

      {/* Description & Technical Requirements */}
      <div className="card p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1915] mb-3">
            Detailed Specification & Scope
          </h2>
          <div
            id="project-detail-description"
            className="text-xs text-[#292524] leading-relaxed whitespace-pre-wrap bg-[#FAF9F5] p-5 rounded-xl border border-[#E5E3DC]"
          >
            {project.description}
          </div>
        </div>

        {/* Required Technical Skills */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1915] mb-3">
            Required Technical Skills & Competencies
          </h2>
          {skills.length === 0 ? (
            <p className="text-xs text-[#7A7670]">
              No specific skill tags required for this project.
            </p>
          ) : (
            <div id="project-detail-skills" className="flex flex-wrap gap-2">
              {skills.map((skill: string) => (
                <span
                  key={skill}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F2F1EC] text-[#1A1915] border border-[#E5E3DC]"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Associated Invitations Section */}
      <div className="card p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DC]">
          <div>
            <h2 className="text-base font-bold text-[#1A1915]">
              Direct Talent Invitations ({invitations.length})
            </h2>
            <p className="text-xs text-[#7A7670] mt-0.5">
              Verified specialists directly invited to review this project.
            </p>
          </div>

          <Link href="/freelancers">
            <Button variant="outline" size="sm" className="text-xs">
              <PlusCircle className="h-3.5 w-3.5 mr-1" /> Invite More Talent
            </Button>
          </Link>
        </div>

        {invitations.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#7A7670] space-y-2 bg-[#FAF9F5] rounded-xl border border-[#E5E3DC]">
            <Users className="h-8 w-8 text-[#A8A29E] mx-auto" />
            <p className="font-semibold text-[#1A1915]">No direct invitations sent yet</p>
            <p className="max-w-sm mx-auto">
              You haven&apos;t invited any specialists to this project yet. You can browse verified freelancers and send direct invitations.
            </p>
            <Link href="/freelancers">
              <Button variant="primary" size="sm" className="mt-2 text-xs">
                Browse Verified Freelancers
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E3DC]">
            {invitations.map((inv: any) => {
              const fl = inv.freelancer;
              const initials = fl?.full_name
                ? fl.full_name
                    .split(" ")
                    .map((n: string) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()
                : "FL";

              const invDate = new Date(inv.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <div
                  key={inv.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#1B3A6B] text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {initials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-[#1A1915]">
                          {fl?.full_name || "Specialist"}
                        </span>
                        <Badge
                          variant={
                            inv.status === "accepted"
                              ? "green"
                              : inv.status === "declined"
                              ? "neutral"
                              : "outline"
                          }
                          size="sm"
                          className="capitalize text-[10px]"
                        >
                          {inv.status}
                        </Badge>
                        <span className="text-[11px] text-[#7A7670]">
                          Dispatched {invDate}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {fl?.professional_headline || "Verified Specialist"} • ${fl?.hourly_rate || 80}/hr
                      </p>
                      {inv.message && (
                        <p className="text-[11px] text-[#7A7670] mt-1 italic bg-[#F7F6F3] px-2.5 py-1 rounded border border-[#E5E3DC]">
                          &quot;{inv.message}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  <Link href="/dashboard/client/messages">
                    <Button variant="secondary" size="sm" className="text-xs shrink-0">
                      <MessageSquare className="h-3.5 w-3.5 mr-1.5" /> Message
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Received Proposals Overview Card */}
      <div className="card p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DC]">
          <div>
            <h2 className="text-base font-bold text-[#1A1915]">
              Received Proposals ({totalProposals})
            </h2>
            <p className="text-xs text-[#7A7670] mt-0.5">
              Review applicant bid structures, cover letters, and proctored assessment credentials.
            </p>
          </div>

          <Link href={`/dashboard/client/projects/${project.id}/proposals`}>
            <Button variant="primary" size="sm" className="text-xs">
              View All Proposals ({totalProposals}) <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </Link>
        </div>

        {totalProposals === 0 ? (
          <div className="p-8 text-center text-xs text-[#7A7670] space-y-2 bg-[#FAF9F5] rounded-xl border border-[#E5E3DC]">
            <Briefcase className="h-8 w-8 text-[#A8A29E] mx-auto" />
            <p className="font-semibold text-[#1A1915]">No proposals received yet</p>
            <p className="max-w-sm mx-auto">
              Your project listing is published on the marketplace. Verified specialists will submit proposals soon. You can also directly invite talent to speed up submissions.
            </p>
          </div>
        ) : (
          <div className="p-4 bg-[#F0F7FF] border border-[#B8D5F5] rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#1B3A6B]" />
              <div>
                <p className="text-xs font-bold text-[#1A1915]">
                  {totalProposals} Specialist Proposals Awaiting Your Review
                </p>
                <p className="text-[11px] text-[#57534E]">
                  Compare proposed milestones, proctored test percentiles, and delivery schedules.
                </p>
              </div>
            </div>

            <Link href={`/dashboard/client/projects/${project.id}/proposals`}>
              <Button variant="primary" size="sm" className="text-xs shrink-0">
                Review Proposals Now
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Project Activity Timeline */}
      <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
          <Activity className="h-4 w-4 text-[#1B3A6B]" />
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
            Project Lifecycle &amp; Activity Log
          </h2>
        </div>

        <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-gray-100">
          <div className="flex items-start gap-3 relative">
            <div className="h-7 w-7 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 z-10">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Project Published to Marketplace</p>
              <p className="text-[11px] text-gray-500">
                Listing activated with {project.experience_level} scope and {formattedBudget} budget.
              </p>
              <span className="text-[10px] text-gray-400 font-mono">{postedDate}</span>
            </div>
          </div>

          {invitations && invitations.length > 0 && (
            <div className="flex items-start gap-3 relative">
              <div className="h-7 w-7 rounded-full bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0 z-10">
                <Send className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Direct Freelancer Invitations Sent</p>
                <p className="text-[11px] text-gray-500">
                  {invitations.length} specialist(s) invited to submit priority proposals.
                </p>
              </div>
            </div>
          )}

          {totalProposals > 0 && (
            <div className="flex items-start gap-3 relative">
              <div className="h-7 w-7 rounded-full bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0 z-10">
                <Briefcase className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Specialist Proposals Received</p>
                <p className="text-[11px] text-gray-500">
                  {totalProposals} verified proposals submitted and awaiting milestone review.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

