import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import ClientReviewsView, { ReviewItem, PendingReviewContract } from "./ClientReviewsView";
import { Star } from "lucide-react";

export const metadata: Metadata = {
  title: "Client Reviews & Ratings | Workora Client Portal",
  description: "Manage feedback submitted for completed contracts and rate verified talent.",
};

export const dynamic = "force-dynamic";

export default async function ClientReviewsPage() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/auth/login?role=client");
  }

  const { clientProfile, user, adminClient } = clientData;

  // 1. Fetch reviews submitted by this client
  const { data: reviewsData, error } = await adminClient
    .from("reviews")
    .select(`
      id,
      contract_id,
      rating,
      title,
      comment,
      created_at,
      contracts (
        id,
        title,
        freelancer_profiles (
          full_name,
          avatar_url,
          professional_headline
        )
      )
    `)
    .eq("reviewer_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching reviews:", error.message);
  }

  const reviews: ReviewItem[] = (reviewsData || []).map((r: any) => ({
    id: r.id,
    contract_id: r.contract_id,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    created_at: r.created_at,
    contract: r.contracts
      ? {
          id: r.contracts.id,
          title: r.contracts.title,
          freelancer: r.contracts.freelancer_profiles,
        }
      : undefined,
  }));

  const reviewedContractIds = new Set(reviews.map((r) => r.contract_id));

  // 2. Fetch contracts belonging to this client to find pending review opportunities
  const { data: clientContracts } = await adminClient
    .from("contracts")
    .select(`
      id,
      title,
      freelancer_id,
      status,
      completed_at,
      freelancer_profiles (
        id,
        full_name,
        avatar_url,
        professional_headline
      ),
      milestones (
        status
      )
    `)
    .eq("client_id", clientProfile.id);

  const pendingContracts: PendingReviewContract[] = [];

  (clientContracts || []).forEach((c: any) => {
    // If not already reviewed
    if (!reviewedContractIds.has(c.id)) {
      const allMilestonesApproved =
        c.milestones &&
        c.milestones.length > 0 &&
        c.milestones.every((m: any) => m.status === "approved");

      if (c.status === "completed" || allMilestonesApproved) {
        pendingContracts.push({
          id: c.id,
          title: c.title,
          freelancer_id: c.freelancer_id,
          completed_at: c.completed_at,
          freelancer: c.freelancer_profiles,
        });
      }
    }
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          <span>Work Management</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Reviews & Ratings
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Review history submitted for hired freelancers, and evaluate recently completed deliverables.
        </p>
      </div>

      <ClientReviewsView
        reviews={reviews}
        pendingContracts={pendingContracts}
      />
    </div>
  );
}

