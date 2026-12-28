"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { MEMBERSHIP_PLANS, MembershipPlan } from "@/lib/marketplace/bidsConfig";
import { isWalletEnabled, WALLET_DISABLED_ERROR } from "@/lib/financial";

export type { MembershipPlan };

export interface FreelancerBidSummary {
  membershipPlan: string;
  planName: string;
  monthlyAllowance: number;
  bonusBids: number;
  usedBids: number;
  availableBids: number;
  bonusExpiresAt: string;
  nextReplenishmentAt: string;
  history: Array<{
    id: string;
    reference: string;
    action: string;
    amount: number;
    description: string;
    date: string;
  }>;
}

export async function getFreelancerBidSummary(): Promise<{
  error: string | null;
  summary: FreelancerBidSummary | null;
}> {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Authentication required.", summary: null };
    }

    const { data: flProfile } = await adminClient
      .from("freelancer_profiles")
      .select("id, created_at")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!flProfile) {
      return { error: "Freelancer profile not found.", summary: null };
    }

    // Query bid ledger events from transactions
    const { data: bidTxRows = [] } = await adminClient
      .from("transactions")
      .select("*")
      .eq("from_user_id", user.id)
      .like("reference_id", "BID-%")
      .order("created_at", { ascending: false });

    // Check if initial early access grant exists
    const hasInitialGrant = bidTxRows.some(
      (tx: any) => tx.type === "bid_grant" && tx.metadata?.is_initial_grant
    );

    let currentPlanId: "free" | "basic" | "plus" | "professional" | "premier" = "free";
    let bonusBids = 14;
    let monthlyAllowance = 6;
    let usedBids = 0;

    const ninetyDaysFromCreation = new Date(
      new Date(flProfile.created_at || Date.now()).getTime() + 90 * 24 * 60 * 60 * 1000
    ).toISOString();

    let bonusExpiresAt = ninetyDaysFromCreation;

    // Next replenishment is 1st of next month
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const nextReplenishmentAt = nextMonth.toISOString();

    if (!hasInitialGrant && isWalletEnabled()) {
      // Automatically provision Early Access Launch Bonus for new/existing account
      const refId = `BID-INIT-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(7).toUpperCase()}`;
      await adminClient.from("transactions").insert({
        reference_id: refId,
        type: "bid_grant",
        status: "completed",
        amount: 20,
        currency: "USD",
        description: "Early Access Launch Bonus: 6 standard bids + 14 promotional bonus bids granted.",
        from_user_id: user.id,
        metadata: {
          is_initial_grant: true,
          plan: "free",
          monthly_allowance: 6,
          bonus_bids: 14,
          bonus_expires_at: ninetyDaysFromCreation,
        },
      });

      // Refetch after grant
      const { data: refreshed } = await adminClient
        .from("transactions")
        .select("*")
        .eq("from_user_id", user.id)
        .like("reference_id", "BID-%")
        .order("created_at", { ascending: false });

      if (refreshed) {
        bidTxRows.push(...refreshed);
      }
    }

    // Tally used bids and grants
    for (const tx of bidTxRows) {
      const meta = tx.metadata || {};
      if (tx.type === "membership_upgrade" && meta.plan) {
        currentPlanId = meta.plan;
        monthlyAllowance = meta.monthly_allowance || monthlyAllowance;
      }
      if (tx.type === "bid_deduction") {
        usedBids += Number(tx.amount || 1);
      }
      if (tx.type === "bid_refund") {
        usedBids = Math.max(0, usedBids - Number(tx.amount || 1));
      }
      if (meta.bonus_expires_at) {
        bonusExpiresAt = meta.bonus_expires_at;
      }
    }

    const totalAllowed = monthlyAllowance + bonusBids;
    const availableBids = Math.max(0, totalAllowed - usedBids);
    const planObj = MEMBERSHIP_PLANS.find((p) => p.id === currentPlanId) || MEMBERSHIP_PLANS[0];

    const history = bidTxRows.map((tx: any) => ({
      id: tx.id,
      reference: tx.reference_id,
      action:
        tx.type === "bid_deduction"
          ? "Proposal Submission"
          : tx.type === "bid_refund"
          ? "Proposal Withdrawal Refund"
          : tx.type === "membership_upgrade"
          ? "Membership Plan Upgrade"
          : "Early Access Promotional Grant",
      amount: tx.type === "bid_deduction" ? -Number(tx.amount || 1) : Number(tx.amount || 1),
      description: tx.description || "Bid ledger transaction",
      date: tx.created_at,
    }));

    return {
      error: null,
      summary: {
        membershipPlan: currentPlanId,
        planName: planObj.name,
        monthlyAllowance,
        bonusBids,
        usedBids,
        availableBids,
        bonusExpiresAt,
        nextReplenishmentAt,
        history,
      },
    };
  } catch (err: any) {
    return { error: err.message, summary: null };
  }
}

export async function upgradeMembershipPlan(planId: string) {
  try {
    if (!isWalletEnabled()) {
      return { error: WALLET_DISABLED_ERROR };
    }

    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Authentication required." };
    }

    const targetPlan = MEMBERSHIP_PLANS.find((p) => p.id === planId);
    if (!targetPlan) {
      return { error: "Invalid membership plan selected." };
    }

    const refId = `BID-UPGRADE-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(7).toUpperCase()}`;

    // Note: Stripe billing integration marked PENDING CONFIGURATION
    const { error: insErr } = await adminClient.from("transactions").insert({
      reference_id: refId,
      type: "membership_upgrade",
      status: "completed",
      amount: targetPlan.monthlyAllowance,
      currency: "USD",
      description: `Upgraded membership tier to ${targetPlan.name} (${targetPlan.monthlyAllowance} monthly bids). External billing gateway: PENDING CONFIGURATION.`,
      from_user_id: user.id,
      metadata: {
        plan: targetPlan.id,
        monthly_allowance: targetPlan.monthlyAllowance,
        price_usd: targetPlan.priceUsd,
        gateway_status: "pending_configuration",
      },
    });

    if (insErr) {
      return { error: insErr.message };
    }

    revalidatePath("/dashboard/freelancer/bids");
    revalidatePath("/dashboard/freelancer");
    return { error: null, success: true, plan: targetPlan };
  } catch (err: any) {
    return { error: err.message };
  }
}

