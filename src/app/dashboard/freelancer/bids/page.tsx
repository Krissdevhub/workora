import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFreelancerBidSummary } from "@/app/actions/bids";
import { isWalletEnabled } from "@/lib/financial";
import FreelancerBidsClientView from "./FreelancerBidsClientView";

export const metadata = {
  title: "Membership & Bids",
  description: "Manage your WEYVORA bidding allowance and early access status.",
};

export const dynamic = "force-dynamic";

export default async function FreelancerBidsPage() {
  const supabase = (await createClient()) as any;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/freelancer/bids");
  }

  const { error, summary } = await getFreelancerBidSummary();

  if (error || !summary) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-gray-200">
        <h2 className="text-sm font-bold text-red-600 mb-1">Unable to Load Bids</h2>
        <p className="text-xs text-gray-500">{error || "Freelancer profile not initialized."}</p>
      </div>
    );
  }

  return <FreelancerBidsClientView initialSummary={summary} walletEnabled={isWalletEnabled()} />;
}

