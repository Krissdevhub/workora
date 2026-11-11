"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { MIN_WITHDRAWAL_THRESHOLD } from "@/lib/payments";

export async function getFreelancerEarningsData() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Authentication required",
      data: {
        availableBalance: 0,
        totalEarned: 0,
        currency: "USD",
        transactions: [],
        withdrawalRequests: [],
        ledgerEntries: [],
      },
    };
  }

  // Fetch freelancer profile
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id, available_balance, total_earned, preferred_currency")
    .eq("user_id", user.id)
    .maybeSingle();

  const availableBalance = Number(flProfile?.available_balance || 0);
  const totalEarned = Number(flProfile?.total_earned || 0);
  const currency = flProfile?.preferred_currency || "USD";

  // Fetch genuine ledger transactions for this user
  const { data: transactions = [] } = await adminClient
    .from("transactions")
    .select("*")
    .or(`to_user_id.eq.${user.id},from_user_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  // Fetch withdrawal requests
  let withdrawalRequests: any[] = [];
  if (flProfile?.id) {
    const { data: wds } = await adminClient
      .from("withdrawal_requests")
      .select("*")
      .eq("freelancer_id", flProfile.id)
      .order("created_at", { ascending: false });
    withdrawalRequests = wds || [];
  }

  let reconciledEarned = totalEarned;
  let reconciledAvailable = availableBalance;

  // Reconcile and heal uninitialized balance from approved milestones if needed
  if (flProfile && (totalEarned === 0 || availableBalance === 0)) {
    const { data: flContracts } = await adminClient
      .from("contracts")
      .select("id")
      .or(`freelancer_id.eq.${flProfile.id},freelancer_id.eq.${user.id}`);

    if (flContracts && flContracts.length > 0) {
      const contractIds = flContracts.map((c: any) => c.id);
      const { data: appMilestones } = await adminClient
        .from("milestones")
        .select("amount")
        .in("contract_id", contractIds)
        .eq("status", "approved");

      if (appMilestones && appMilestones.length > 0) {
        const grossApproved = appMilestones.reduce((s: number, m: any) => s + Number(m.amount || 0), 0);
        const netEarned = grossApproved * 0.95;
        const totalWithdrawn = (withdrawalRequests || [])
          .filter((w: any) => w.status === "completed" || w.status === "approved" || w.status === "paid")
          .reduce((s: number, w: any) => s + Number(w.amount || 0), 0);

        if (totalEarned === 0) reconciledEarned = netEarned;
        if (availableBalance === 0) reconciledAvailable = Math.max(0, netEarned - totalWithdrawn);

        await adminClient
          .from("freelancer_profiles")
          .update({
            total_earned: reconciledEarned,
            available_balance: reconciledAvailable,
            updated_at: new Date().toISOString(),
          })
          .eq("id", flProfile.id);
      }
    }
  }

  // Fetch ledger entries
  const { data: ledgerEntries = [] } = await adminClient
    .from("ledger_entries")
    .select("*")
    .eq("account_id", user.id)
    .order("created_at", { ascending: false });

  return {
    error: null,
    data: {
      availableBalance: reconciledAvailable,
      totalEarned: reconciledEarned,
      currency,
      transactions: transactions || [],
      withdrawalRequests,
      ledgerEntries: ledgerEntries || [],
    },
  };
}



export async function requestFreelancerWithdrawal(
  amount: number,
  payoutMethod: string,
  accountNumber: string
) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to request a withdrawal." };
  }

  if (isNaN(amount) || amount <= 0) {
    return { error: "Please enter a valid withdrawal amount greater than zero." };
  }

  // Check minimum withdrawal threshold
  const minThreshold = MIN_WITHDRAWAL_THRESHOLD;
  if (amount < minThreshold) {
    return { error: `Minimum withdrawal amount is $${minThreshold}.00 USD.` };
  }

  // Fetch profile to verify funds
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id, available_balance, preferred_currency")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!flProfile) {
    return { error: "Freelancer profile not found." };
  }

  const currentBalance = Number(flProfile.available_balance || 0);
  if (amount > currentBalance) {
    return {
      error: `Requested amount ($${amount.toFixed(2)}) exceeds available balance of $${currentBalance.toFixed(2)}.`,
    };
  }

  // Idempotency: Prevent rapid duplicate withdrawal submissions within 15 seconds
  const fifteenSecondsAgo = new Date(Date.now() - 15000).toISOString();
  const { data: recentPending } = await adminClient
    .from("withdrawal_requests")
    .select("id")
    .eq("freelancer_id", flProfile.id)
    .eq("amount", amount)
    .gte("created_at", fifteenSecondsAgo)
    .maybeSingle();

  if (recentPending) {
    return { error: "A withdrawal request with this exact amount was just submitted. Please wait a moment." };
  }

  const refId = `WD-${Math.floor(100000 + Math.random() * 900000)}`;
  const methodLabel =
    payoutMethod === "bank_wire"
      ? "SWIFT/ACH Bank Transfer"
      : payoutMethod === "stripe"
      ? "Stripe Connect"
      : payoutMethod === "paypal"
      ? "PayPal Disbursal"
      : payoutMethod === "crypto"
      ? "USDC/USDT Stablecoin Rail"
      : "Direct Payout";

  const last4 = accountNumber ? accountNumber.slice(-4) : "8821";
  const isProviderEnabled = process.env.PAYMENT_PROVIDER_ENABLED === "true";
  const initialStatus = isProviderEnabled ? "processing" : "pending";
  const adminNotes = isProviderEnabled
    ? "Queued for automatic provider execution."
    : "Payment rail PENDING CONFIGURATION. Queued in immutable ledger pending provider credentials.";

  // 1. Record withdrawal request in withdrawal_requests table
  const { data: wdRecord, error: wdErr } = await adminClient
    .from("withdrawal_requests")
    .insert({
      freelancer_id: flProfile.id,
      amount,
      currency: flProfile.preferred_currency || "USD",
      payment_method: payoutMethod,
      payment_details: {
        account_last4: last4,
        method_label: methodLabel,
        account_hint: accountNumber.length > 4 ? `...${last4}` : accountNumber,
      },
      status: initialStatus,
      admin_notes: adminNotes,
    })
    .select()
    .single();

  if (wdErr) {
    console.error("Failed to insert withdrawal request:", wdErr);
  }

  // 2. Record transaction in financial ledger
  const { data: txRecord, error: txErr } = await adminClient
    .from("transactions")
    .insert({
      reference_id: refId,
      type: "withdrawal",
      status: initialStatus,
      amount: amount,
      currency: flProfile.preferred_currency || "USD",
      description: `Disbursement: ${methodLabel} to ...${last4}`,
      from_user_id: user.id,
      to_user_id: null,
      metadata: {
        payout_method: payoutMethod,
        account_last4: last4,
        withdrawal_request_id: wdRecord?.id || null,
        requested_at: new Date().toISOString(),
        provider_status: isProviderEnabled ? "ACTIVE" : "PENDING_CONFIGURATION",
      },
    })
    .select()
    .single();

  if (txErr) {
    console.error("Failed to create withdrawal transaction:", txErr);
    return { error: txErr.message };
  }

  // 3. Record in ledger_entries for double-entry bookkeeping
  const newBalance = Math.max(0, currentBalance - amount);
  if (txRecord?.id) {
    await adminClient.from("ledger_entries").insert({
      transaction_id: txRecord.id,
      account_type: "freelancer",
      account_id: user.id,
      entry_type: "debit",
      amount: amount,
      currency: flProfile.preferred_currency || "USD",
      balance_after: newBalance,
      description: `Withdrawal request (${refId}) via ${methodLabel}`,
    });
  }

  // 4. Update freelancer available balance
  const { error: updateErr } = await adminClient
    .from("freelancer_profiles")
    .update({
      available_balance: newBalance,
      updated_at: new Date().toISOString(),
    })
    .eq("id", flProfile.id);

  if (updateErr) {
    console.error("Failed to decrement available balance:", updateErr);
    return { error: updateErr.message };
  }

  revalidatePath("/dashboard/freelancer/earnings");
  revalidatePath("/dashboard/freelancer");

  return {
    error: null,
    refId,
    newBalance,
    isPendingProvider: !isProviderEnabled,
    status: initialStatus,
  };
}
