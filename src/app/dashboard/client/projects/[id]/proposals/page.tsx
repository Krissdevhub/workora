import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { parseHiringMetadata } from "@/lib/client-utils";
import { formatCurrency } from "@/lib/currency";
import { getBulkFreelancerCredentials } from "@/app/actions/assessments";
import { VerifiedCredentialBadge } from "@/components/certificates/VerifiedCredentialBadge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  CheckCircle2,
  Award,
  ShieldCheck,
  Star,
  MessageSquare,
  ArrowRight,
  Inbox,
  UserCheck,
} from "lucide-react";

export const metadata = {
  title: "Review Proposals | Workora",
};

interface ProposalsReviewPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProposalsReviewPage({
  params,
}: ProposalsReviewPageProps) {
  const { id } = await params;
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch client profile
  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id, hiring_requirements")
    .eq("user_id", user.id)
    .maybeSingle();

  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const preferredCurrency = hiringMeta.currency_preference || "USD";

  if (!clientProfile) {
    redirect("/dashboard/client");
  }

  // 1. Verify project exists AND belongs strictly to THIS client
  const { data: project } = await adminClient
    .from("projects")
    .select("id, title, client_id, budget_min, budget_max, currency, status, proposal_count, project_type")
    .eq("id", id)
    .maybeSingle();

  if (!project || project.client_id !== clientProfile.id) {
    // Client isolation check: If project does not belong to this client, reject access!
    redirect("/dashboard/client/projects");
  }

  // 2. Fetch proposals for this project
  const { data: proposals = [] } = await adminClient
    .from("proposals")
    .select(`
      id,
      freelancer_id,
      bid_amount,
      currency,
      delivery_days,
      cover_letter,
      status,
      submitted_at,
      freelancer:freelancer_profiles(
        id,
        user_id,
        full_name,
        country,
        rating,
        review_count,
        avatar_url,
        professional_headline
      )
    `)
    .eq("project_id", id)
    .order("submitted_at", { ascending: false });

  const isHourly = project?.project_type === "hourly";
  
  // Hydrate credentials for proposal candidates
  const userIds = (proposals || [])
    .map((p: any) => p.freelancer?.user_id)
    .filter(Boolean);
  const credentialsMap = await getBulkFreelancerCredentials(userIds);

  const proposalsList = (proposals || []).map((p: any) => ({
    ...p,
    freelancer: {
      ...p.freelancer,
      credentials: p.freelancer?.user_id ? credentialsMap[p.freelancer.user_id] || [] : [],
    },
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/client/projects"
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1 mb-2"
        >
          <ChevronLeft className="h-4 w-4" /> Back to My Projects
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1915]">
              Received Candidate Proposals
            </h1>
            <p className="text-xs text-[#7A7670] mt-1">
              {project.title} • Review verified talent proposals
            </p>
          </div>
          <Badge variant="blue">{proposalsList.length} Applicants</Badge>
        </div>
      </div>

      {/* Proposals Stream or Empty State */}
      {proposalsList.length === 0 ? (
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
            <Inbox className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[#1A1915]">
            No proposals submitted yet
          </h2>
          <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
            This project has not received any candidate bids yet. Once verified freelancers submit their proposals, you will be able to review their bids, timelines, and assessment scores here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Side-by-Side Comparison Matrix */}
          {proposalsList.length >= 2 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Candidate Comparison Matrix
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-400 font-semibold">
                      <th className="py-2 pr-4">Candidate</th>
                      <th className="py-2 px-4">Proposed Bid</th>
                      <th className="py-2 px-4">{isHourly ? "Duration" : "Delivery"}</th>
                      <th className="py-2 px-4">Rating</th>
                      <th className="py-2 px-4">Status</th>
                      <th className="py-2 pl-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {proposalsList.map((p: any) => (
                      <tr key={`comp-${p.id}`} className="hover:bg-gray-50/50">
                        <td className="py-2.5 pr-4 font-bold text-gray-900">
                          {p.freelancer?.full_name || "Specialist"}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-bold text-emerald-700">
                          {formatCurrency(p.bid_amount, preferredCurrency, {
                            fromCurrency: p.currency || "USD",
                          })}{isHourly ? "/hr" : ""}
                        </td>
                        <td className="py-2.5 px-4 text-gray-600">
                          {p.delivery_days} {p.delivery_days === 1 ? "day" : "days"}
                        </td>
                        <td className="py-2.5 px-4 text-gray-700 font-medium">
                          ★ {p.freelancer?.rating ? p.freelancer.rating.toFixed(1) : "5.0"}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="capitalize text-[11px] font-semibold text-gray-700">
                            {p.status}
                          </span>
                        </td>
                        <td className="py-2.5 pl-4 text-right">
                          <Link
                            href={`/dashboard/client/proposals/${p.id}`}
                            className="text-xs font-bold text-[#1B3A6B] hover:underline"
                          >
                            Review &rarr;
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Proposals Cards Stream */}
          <div className="space-y-4">
          {proposalsList.map((prop: any) => {
            const freelancer = prop.freelancer || {};
            const initials = freelancer.full_name
              ? freelancer.full_name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase()
              : "FL";

            const submittedDate = new Date(prop.submitted_at || prop.created_at || Date.now()).toLocaleDateString(
              "en-US",
              {
                month: "short",
                day: "numeric",
                year: "numeric",
              }
            );

            return (
              <div
                key={prop.id}
                className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E5E3DC]">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-full bg-[#EEF2F8] border border-[#C5D2E8] flex items-center justify-center font-bold text-[#1B3A6B] text-base shrink-0">
                      {initials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/freelancers/${freelancer.id}`}
                          className="text-base font-bold text-[#1A1915] hover:text-[#1B3A6B] hover:underline"
                        >
                          {freelancer.full_name || "Verified Freelancer"}
                        </Link>
                        <Badge variant="green" size="sm">
                          <ShieldCheck className="h-3 w-3 mr-1 inline" /> Verified
                        </Badge>
                      </div>
                      <p className="text-xs text-[#7A7670] mt-0.5">
                        {freelancer.country || "Global Remote"} • ★{" "}
                        {freelancer.rating ? freelancer.rating.toFixed(1) : "5.0"} (
                        {freelancer.review_count || 0} reviews)
                      </p>
                      {freelancer.professional_headline && (
                        <p className="text-xs text-gray-600 mt-1">
                          {freelancer.professional_headline}
                        </p>
                      )}
                      {Array.isArray(freelancer.credentials) && freelancer.credentials.length > 0 && (
                        <div className="mt-2">
                          <VerifiedCredentialBadge credentials={freelancer.credentials} maxVisible={2} />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <span className="text-2xl font-extrabold text-[#1A1915] block">
                      {formatCurrency(prop.bid_amount, preferredCurrency, {
                        fromCurrency: prop.currency || "USD",
                      })}{isHourly ? "/hr" : ""}
                    </span>
                    <span className="text-xs text-[#7A7670] block">
                      {isHourly ? "Est. engagement:" : "Est. delivery:"} {prop.delivery_days} {prop.delivery_days === 1 ? "day" : "days"}
                    </span>
                  </div>
                </div>

                {/* Cover Letter */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-[#1A1915]">
                    Cover Letter &amp; Technical Approach:
                  </span>
                  <p className="text-xs text-[#4A4740] leading-relaxed whitespace-pre-line bg-[#FAF9F5] p-3.5 rounded-lg border border-[#E5E3DC]">
                    {prop.cover_letter}
                  </p>
                </div>

                {/* Footer Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
                  <span className="text-[#7A7670]">
                    Submitted {submittedDate} • Status:{" "}
                    <strong className="text-gray-900 capitalize">
                      {prop.status}
                    </strong>
                  </span>

                  <div className="flex items-center gap-2">
                    <Link href={`/dashboard/client/proposals/${prop.id}`}>
                      <Button variant="primary" size="sm" className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Review &amp; Hire
                      </Button>
                    </Link>

                    {prop.status !== "withdrawn" && (
                      <Link href={`/dashboard/client/messages?proposalId=${prop.id}`}>
                        <Button variant="secondary" size="sm">
                          <MessageSquare className="h-3.5 w-3.5 mr-1.5" /> Message
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}
    </div>
  );
}
