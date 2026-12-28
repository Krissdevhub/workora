import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import ActivityTimelineView, { ActivityEvent } from "./ActivityTimelineView";
import { Activity } from "lucide-react";
import { formatCurrency } from "@/lib/currency";

export const metadata: Metadata = {
  title: "Client Activity History | WEYVORA Client Portal",
  description: "Unified chronological audit trail of all projects, proposals, contracts, milestones, and disbursements.",
};

export const dynamic = "force-dynamic";

export default async function ClientActivityPage() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/auth/login?role=client");
  }

  const { clientProfile, user, adminClient } = clientData;

  let preferredCurrency = "USD";
  if (clientProfile?.hiring_requirements) {
    try {
      const meta =
        typeof clientProfile.hiring_requirements === "string"
          ? JSON.parse(clientProfile.hiring_requirements)
          : clientProfile.hiring_requirements;
      if (meta?.currency_preference) preferredCurrency = meta.currency_preference;
    } catch {}
  }

  const events: ActivityEvent[] = [];

  // 1. Fetch Client Projects
  const { data: projects } = await adminClient
    .from("projects")
    .select("id, title, status, created_at, updated_at")
    .eq("client_id", clientProfile.id);

  const projectIds = (projects || []).map((p: any) => p.id);

  (projects || []).forEach((p: any) => {
    events.push({
      id: `proj-${p.id}`,
      category: "project",
      title: `Project Posted: "${p.title}"`,
      description: `Project registered with status "${p.status}". Open for proposals from vetted talent.`,
      timestamp: p.created_at,
      actionUrl: `/dashboard/client/projects/${p.id}`,
      actionLabel: "View Project",
    });
  });

  // 2. Fetch Proposals received on client projects
  if (projectIds.length > 0) {
    const { data: proposals } = await adminClient
      .from("proposals")
      .select(`
        id,
        bid_amount,
        status,
        created_at,
        projects (id, title),
        freelancer_profiles (full_name)
      `)
      .in("project_id", projectIds);

    (proposals || []).forEach((pr: any) => {
      events.push({
        id: `prop-${pr.id}`,
        category: "proposal",
        title: `Proposal Received for "${pr.projects?.title}"`,
        description: `${pr.freelancer_profiles?.full_name || "A specialist"} submitted a proposal of ${formatCurrency(
          pr.bid_amount,
          preferredCurrency,
          { fromCurrency: pr.currency || "USD", showOriginal: true }
        )} (Status: ${pr.status}).`,
        timestamp: pr.created_at,
        actionUrl: `/dashboard/client/proposals/${pr.id}`,
        actionLabel: "Review Proposal",
      });
    });
  }

  // 3. Fetch Contracts
  const { data: contracts } = await adminClient
    .from("contracts")
    .select(`
      id,
      title,
      total_amount,
      currency,
      status,
      created_at,
      completed_at,
      freelancer_profiles (full_name)
    `)
    .eq("client_id", clientProfile.id);

  const contractIds = (contracts || []).map((c: any) => c.id);

  (contracts || []).forEach((c: any) => {
    events.push({
      id: `contract-${c.id}`,
      category: "contract",
      title: `Contract Active: "${c.title}"`,
      description: `Agreement initiated with ${c.freelancer_profiles?.full_name || "talent"} for ${formatCurrency(
        c.total_amount,
        preferredCurrency,
        { fromCurrency: c.currency || "USD", showOriginal: true }
      )} with escrow protection.`,
      timestamp: c.created_at,
      actionUrl: `/dashboard/client/contracts/${c.id}`,
      actionLabel: "Inspect Contract",
    });

    if (c.completed_at) {
      events.push({
        id: `contract-complete-${c.id}`,
        category: "contract",
        title: `Contract Completed: "${c.title}"`,
        description: `All milestones finished and verified. Engagement marked as completed.`,
        timestamp: c.completed_at,
        actionUrl: `/dashboard/client/contracts/${c.id}`,
        actionLabel: "View Contract",
      });
    }
  });

  // 4. Fetch Milestones
  if (contractIds.length > 0) {
    const { data: milestones } = await adminClient
      .from("milestones")
      .select(`
        id,
        contract_id,
        title,
        amount,
        currency,
        status,
        submitted_at,
        approved_at,
        created_at
      `)
      .in("contract_id", contractIds);

    (milestones || []).forEach((m: any) => {
      if (m.submitted_at) {
        events.push({
          id: `ms-sub-${m.id}`,
          category: "milestone",
          title: `Milestone Deliverable Submitted: "${m.title}"`,
          description: `Freelancer submitted completed work for milestone valued at ${formatCurrency(
            m.amount,
            preferredCurrency,
            { fromCurrency: m.currency || "USD", showOriginal: true }
          )}.`,
          timestamp: m.submitted_at,
          actionUrl: `/dashboard/client/milestones`,
          actionLabel: "Review Submission",
        });
      }

      if (m.approved_at) {
        events.push({
          id: `ms-app-${m.id}`,
          category: "milestone",
          title: `Milestone Approved: "${m.title}"`,
          description: `Deliverables verified and accepted. Escrow released to the freelancer.`,
          timestamp: m.approved_at,
          actionUrl: `/dashboard/client/milestones`,
          actionLabel: "View Milestone",
        });
      }
    });
  }

  // 5. Fetch Transactions
  const { data: transactions } = await adminClient
    .from("transactions")
    .select("id, reference_id, amount, currency, description, created_at, status")
    .eq("from_user_id", user.id);

  (transactions || []).forEach((tx: any) => {
    events.push({
      id: `tx-${tx.id}`,
      category: "payment",
      title: `Disbursement Settled (${tx.reference_id})`,
      description: `${tx.description} — ${formatCurrency(
        tx.amount,
        preferredCurrency,
        { fromCurrency: tx.currency || "USD", showOriginal: true }
      )} (Status: ${tx.status}).`,
      timestamp: tx.created_at,
      actionUrl: `/dashboard/client/billing/history`,
      actionLabel: "Inspect Ledger",
    });
  });

  // 6. Fetch Reviews
  const { data: reviews } = await adminClient
    .from("reviews")
    .select("id, rating, title, created_at, contract_id")
    .eq("reviewer_id", user.id);

  (reviews || []).forEach((r: any) => {
    events.push({
      id: `rev-${r.id}`,
      category: "review",
      title: `Client Review Submitted (${r.rating} Stars)`,
      description: `"${r.title}" — Public testimonial published on freelancer's profile.`,
      timestamp: r.created_at,
      actionUrl: `/dashboard/client/reviews`,
      actionLabel: "View Reviews",
    });
  });

  // Sort all events by timestamp descending
  events.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <Activity className="w-4 h-4 text-[#1B3A6B]" />
          <span>Work Management</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Client Activity History
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Complete transparent audit timeline of your projects, proposals, contracts, and financial operations.
        </p>
      </div>

      <ActivityTimelineView events={events} />
    </div>
  );
}

