import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import { parseHiringMetadata } from "@/lib/client-utils";
import ClientProfileForm from "./ClientProfileForm";

export const metadata: Metadata = {
  title: "Company Profile & Identity | Client Portal | Workora",
  description: "Manage your client and company profile, branding, contact details, and public verification.",
};

export const dynamic = "force-dynamic";

export default async function ClientProfilePage() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/login?redirectTo=/dashboard/client/profile");
  }

  const { user, clientProfile, adminClient } = clientData;

  let profile = clientProfile;

  if (!profile) {
    try {
      const { data: created } = await adminClient
        .from("client_profiles")
        .insert({
          user_id: user.id,
          full_name:
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "Client",
          company_name: user.user_metadata?.company_name || null,
        })
        .select()
        .maybeSingle();

      profile = created;
    } catch (e) {
      console.error("Auto profile creation failed:", e);
    }
  }

  // Fallback defaults so the page never fails even if database record is incomplete
  const safeProfile = profile || {
    user_id: user.id,
    full_name:
      user.user_metadata?.full_name || user.email?.split("@")[0] || "Client",
    company_name: user.user_metadata?.company_name || "",
    industry: "Software & Technology",
    country: "",
    timezone: "",
    profile_completion: 20,
    hiring_requirements: "{}",
    total_spent: 0,
    rating: 0,
    review_count: 0,
  };

  const metadata = parseHiringMetadata(safeProfile?.hiring_requirements);
  const preferredCurrency = metadata.currency_preference || "USD";

  // 1. Calculate actual Total Spent strictly from this client's completed transactions
  const { data: clientTx } = await adminClient
    .from("transactions")
    .select("amount")
    .eq("from_user_id", user.id)
    .eq("status", "completed");

  const calculatedTotalSpent = (clientTx || []).reduce(
    (sum: number, tx: any) => sum + Number(tx.amount || 0),
    0
  );

  const totalSpent =
    calculatedTotalSpent > 0
      ? calculatedTotalSpent
      : Number(safeProfile.total_spent || 0);

  // 2. Calculate actual Client Rating & Review Count strictly for this client
  const { data: clientReviews } = await adminClient
    .from("reviews")
    .select("rating")
    .eq("reviewee_id", user.id)
    .eq("is_public", true);

  const actualReviewCount = clientReviews?.length || 0;
  const actualRating =
    actualReviewCount > 0
      ? (
          clientReviews!.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) /
          actualReviewCount
        ).toFixed(2)
      : safeProfile.review_count && Number(safeProfile.review_count) > 0 && safeProfile.rating && Number(safeProfile.rating) > 0
      ? Number(safeProfile.rating).toFixed(2)
      : null;

  const verifiedStats = {
    totalSpent,
    rating: actualRating,
    reviewCount: actualReviewCount || Number(safeProfile.review_count || 0),
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Company Profile &amp; Identity
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Manage your verified organization profile, business presence, and hiring identity across Workora.
        </p>
      </div>

      <ClientProfileForm
        initialProfile={safeProfile}
        initialMeta={metadata}
        email={user.email || ""}
        stats={verifiedStats}
        preferredCurrency={preferredCurrency}
      />
    </div>
  );
}
