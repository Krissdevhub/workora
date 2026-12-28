import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Clock, CheckCircle2, ChevronRight, MessageSquare, Inbox } from "lucide-react";
import { WithdrawProposalButton } from "@/components/freelancer/WithdrawProposalButton";
import { getCurrencySymbol } from "@/lib/currency";

export const metadata = {
  title: "My Submitted Proposals | Workora",
};

export const dynamic = "force-dynamic";

function formatProposalBid(
  amount: number | string,
  currencyCode: string = "USD",
  isHourly: boolean = false
): string {
  const num = Number(amount || 0);
  const symbol = getCurrencySymbol(currencyCode);
  const formatted = num.toLocaleString("en-US", {
    minimumFractionDigits: num % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted} ${currencyCode}${isHourly ? "/hr" : ""}`;
}

function formatEngagementDuration(
  days: number | string | null | undefined,
  isHourly: boolean = false
): string {
  const count = Number(days || 0);
  const unit = count === 1 ? "day" : "days";
  if (isHourly) {
    return `Estimated Engagement: ${count} ${unit}`;
  }
  return `Proposed Delivery: ${count} ${unit}`;
}

export default async function FreelancerProposalsPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get freelancer profile
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  const freelancerId = flProfile?.id;

  // Fetch proposals submitted by this freelancer
  const { data: proposals = [] } = freelancerId
    ? await adminClient
        .from("proposals")
        .select(`
          id,
          project_id,
          bid_amount,
          currency,
          delivery_days,
          cover_letter,
          status,
          submitted_at,
          project:projects(
            id,
            title,
            budget_min,
            budget_max,
            currency,
            project_type,
            client:client_profiles(company_name, full_name)
          )
        `)
        .eq("freelancer_id", freelancerId)
        .order("submitted_at", { ascending: false })
    : { data: [] };

  const proposalsList = proposals || [];

  // Map project_id -> conversationId ONLY when the client has already sent at least 1 message
  const clientInitiatedConvByProject = new Map<string, string>();
  const { data: userConvs = [] } = await adminClient
    .from("conversations")
    .select("id, project_id")
    .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`);

  if (userConvs && userConvs.length > 0) {
    const convIds = userConvs.map((c: any) => c.id);
    const { data: clientMsgs = [] } = await adminClient
      .from("messages")
      .select("conversation_id")
      .in("conversation_id", convIds)
      .neq("sender_id", user.id);

    const initiatedConvIdSet = new Set((clientMsgs || []).map((m: any) => m.conversation_id));
    for (const c of userConvs) {
      if (c.project_id && initiatedConvIdSet.has(c.id)) {
        clientInitiatedConvByProject.set(c.project_id, c.id);
      }
    }
  }

  const totalCount = proposalsList.length;
  const activeCount = proposalsList.filter((p: any) =>
    ["pending", "submitted", "under_review", "shortlisted"].includes(p.status)
  ).length;
  const acceptedCount = proposalsList.filter((p: any) =>
    ["accepted", "awarded"].includes(p.status)
  ).length;
  const winRate = totalCount > 0 ? Math.round((acceptedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1915]">
            My Submitted Proposals
          </h1>
          <p className="text-xs text-[#7A7670] mt-1">
            Track client review status, proposal terms, and milestone negotiations. Zero connects or bidding fees.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/freelancer/invitations">
            <Button variant="secondary" size="sm">
              <Inbox className="h-4 w-4 mr-1.5" /> Client Invitations
            </Button>
          </Link>
          <Link href="/dashboard/freelancer/projects">
            <Button variant="primary" size="sm">
              <Search className="h-4 w-4 mr-1.5" /> Find More Projects
            </Button>
          </Link>
        </div>
      </div>

      {/* Proposal Analytics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white border border-[#E5E3DC] shadow-xs">
          <span className="text-[10px] uppercase font-bold text-[#7A7670] block">Total Proposals</span>
          <span className="text-xl font-black text-[#1A1915]">{totalCount}</span>
        </div>
        <div className="p-4 rounded-xl bg-white border border-[#E5E3DC] shadow-xs">
          <span className="text-[10px] uppercase font-bold text-[#7A7670] block">Under Review</span>
          <span className="text-xl font-black text-[#1B3A6B]">{activeCount}</span>
        </div>
        <div className="p-4 rounded-xl bg-white border border-[#E5E3DC] shadow-xs">
          <span className="text-[10px] uppercase font-bold text-[#7A7670] block">Accepted / Hired</span>
          <span className="text-xl font-black text-emerald-800">{acceptedCount}</span>
        </div>
        <div className="p-4 rounded-xl bg-white border border-[#E5E3DC] shadow-xs">
          <span className="text-[10px] uppercase font-bold text-[#7A7670] block">Win Rate</span>
          <span className="text-xl font-black text-indigo-900">{winRate}%</span>
        </div>
      </div>

      {proposalsList.length === 0 ? (
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
            <Inbox className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[#1A1915]">
            No proposals submitted yet
          </h2>
          <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
            You haven&apos;t placed any bids on marketplace projects yet. Browse active client projects to submit your proposal.
          </p>
          <div className="pt-2">
            <Link href="/dashboard/freelancer/projects">
              <Button variant="primary" size="sm">
                <Search className="h-3.5 w-3.5 mr-1.5" /> Browse Projects
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {proposalsList.map((item: any) => {
            const project = item.project || {};
            const clientName =
              project.client?.company_name ||
              project.client?.full_name ||
              "Client Organization";

            const submittedDate = new Date(
              item.submitted_at || item.created_at || Date.now()
            ).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            const isHourly = project.project_type === "hourly";
            const projSymbol = getCurrencySymbol(project.currency || "USD");
            const projectBudget = project.budget_max
              ? `${projSymbol}${Number(project.budget_min || 0).toLocaleString()} - ${projSymbol}${Number(project.budget_max).toLocaleString()} ${project.currency || "USD"}${isHourly ? "/hr" : ""}`
              : `${projSymbol}${Number(project.budget_min || 0).toLocaleString()} ${project.currency || "USD"}${isHourly ? "/hr" : ""}`;

            const durationText = formatEngagementDuration(item.delivery_days, isHourly);
            const bidText = formatProposalBid(item.bid_amount, item.currency, isHourly);

            return (
              <div
                key={item.id}
                className="card p-6 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B] transition-colors shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        item.status === "shortlisted" || item.status === "awarded" || item.status === "accepted"
                          ? "green"
                          : item.status === "withdrawn" || item.status === "rejected"
                          ? "red"
                          : "neutral"
                      }
                      size="sm"
                      className="capitalize"
                    >
                      {item.status}
                    </Badge>
                    <span className="text-xs text-[#7A7670]">Submitted {submittedDate}</span>
                    <span>•</span>
                    <span className="text-xs font-semibold text-[#1A1915]">{clientName}</span>
                    {isHourly && (
                      <>
                        <span>•</span>
                        <span className="text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          Hourly Contract
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="text-base font-bold text-[#1A1915]">
                    <Link
                      href={`/dashboard/freelancer/projects/${project.id || item.project_id}`}
                      className="hover:text-[#1B3A6B] transition-colors"
                    >
                      {project.title || "Project Requirement"}
                    </Link>
                  </h2>

                  <p className="text-xs text-[#7A7670]">
                    Client Budget:{" "}
                    <span className="font-semibold text-[#1A1915]">
                      {projectBudget}
                    </span>{" "}
                    • {durationText}
                  </p>
                </div>

                <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-[#E5E3DC] gap-2">
                  <div>
                    <span className="text-xs text-[#7A7670] block">Your Proposed Bid</span>
                    <span className="text-xl font-extrabold text-[#1A1915]">
                      {bidText}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {["pending", "submitted", "shortlisted"].includes(item.status) && (
                      <WithdrawProposalButton
                        proposalId={item.id}
                        projectTitle={project.title || "Project"}
                      />
                    )}
                    {clientInitiatedConvByProject.has(item.project_id) ? (
                      <Link
                        href={`/dashboard/freelancer/messages?conversationId=${clientInitiatedConvByProject.get(
                          item.project_id
                        )}`}
                      >
                        <Button variant="secondary" size="sm">
                          <MessageSquare className="h-3.5 w-3.5 mr-1" /> Messages
                        </Button>
                      </Link>
                    ) : (
                      <span
                        title="Clients must send the first message before you can chat"
                        className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#FAF9F5] border border-[#E5E3DC] text-[#7A7670]"
                      >
                        <Clock className="h-3 w-3 mr-1" /> Awaiting client message
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
