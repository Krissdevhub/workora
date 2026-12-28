"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  WithdrawalService,
  PaymentOrderService,
  PaymentVerificationService,
  manualUPIProvider,
  getOrCreateWallet,
  syncWalletBalances,
  executeLedgerTransaction,
  getConfiguredDepositFeePercentage,
  listPaymentOrderRecords,
  fetchCompletedMilestoneFundingTxs,
  razorpayProvider,
  SupportedCurrency,
  DEFAULT_CURRENCY,
  isWalletEnabled,
  WALLET_DISABLED_ERROR,
} from "@/lib/financial";

/**
 * Retrieves full financial summary for a freelancer (Wallet, Earnings, Transactions, Withdrawals)
 */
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
        walletEnabled: isWalletEnabled(),
        availableBalance: 0,
        pendingBalance: 0,
        reservedBalance: 0,
        totalEarned: 0,
        currency: DEFAULT_CURRENCY,
        transactions: [],
        withdrawalRequests: [],
        ledgerEntries: [],
        bankAccounts: [],
      },
    };
  }

  // Fetch freelancer profile
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id, available_balance, total_earned, preferred_currency")
    .eq("user_id", user.id)
    .maybeSingle();

  const currency = (flProfile?.preferred_currency || DEFAULT_CURRENCY) as SupportedCurrency;

  // Retrieve wallet
  const wallet = await getOrCreateWallet(user.id, "freelancer", currency);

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

  // Fetch ledger entries
  const { data: ledgerEntries = [] } = await adminClient
    .from("ledger_entries")
    .select("*")
    .eq("account_id", user.id)
    .order("created_at", { ascending: false });

  // Fetch verified bank accounts
  const bankAccounts = await WithdrawalService.getUserBankAccounts(user.id);

  return {
    error: null,
    data: {
      walletEnabled: isWalletEnabled(),
      availableBalance: wallet.availableBalance,
      pendingBalance: wallet.pendingBalance,
      reservedBalance: wallet.reservedBalance,
      totalEarned: wallet.totalEarned,
      currency,
      transactions: transactions || [],
      withdrawalRequests,
      ledgerEntries: ledgerEntries || [],
      bankAccounts,
      isFrozen: wallet.isFrozen,
    },
  };
}

/**
 * Retrieves full financial summary for a client (Wallet, Deposits, Reserved Escrow, Spending, Invoices)
 */
export async function getClientWalletData() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Authentication required",
      data: null,
    };
  }

  const { data: clProfile } = await adminClient
    .from("client_profiles")
    .select("id, total_spent, hiring_requirements")
    .eq("user_id", user.id)
    .maybeSingle();

  const currency = (clProfile?.hiring_requirements?.currency_preference || DEFAULT_CURRENCY) as SupportedCurrency;
  const wallet = await getOrCreateWallet(user.id, "client", currency);

  // Fetch transactions (exclude unverified/staging payment_order records which belong in depositOrders)
  const { data: rawTransactions = [] } = await adminClient
    .from("transactions")
    .select("*")
    .or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  const transactions = (rawTransactions || []).filter(
    (t: any) => t.metadata?.record_kind !== "payment_order"
  );

  // Fetch active contracts and reserved escrow
  let activeEscrow = 0;
  let activeContractsList: any[] = [];
  if (clProfile?.id) {
    const { data: contracts = [] } = await adminClient
      .from("contracts")
      .select("id, title, status, milestones(id, title, amount, status)")
      .eq("client_id", clProfile.id);

    activeContractsList = contracts || [];
    activeContractsList.forEach((c: any) => {
      (c.milestones || []).forEach((m: any) => {
        if (m.status === "funded" || m.status === "submitted" || m.status === "revision_requested") {
          activeEscrow += Number(m.amount || 0);
        }
      });
    });
  }

  // Fetch recent top-up payment orders (supports payment_orders table or live fallback)
  let depositOrders: any[] = [];
  try {
    const orderRes = await listPaymentOrderRecords(adminClient, {
      userId: user.id,
      orderType: "wallet_deposit",
      limit: 10,
    });
    depositOrders = orderRes.orders || [];
  } catch {
    // ignore
  }

  const depositFeePercentage = await getConfiguredDepositFeePercentage();

  return {
    error: null,
    data: {
      walletEnabled: isWalletEnabled(),
      availableBalance: wallet.availableBalance,
      reservedBalance: activeEscrow,
      totalDeposited: wallet.totalDeposited,
      totalPlatformFees: wallet.totalPlatformFees || 0,
      totalSpent: wallet.totalSpent,
      depositFeePercentage,
      currency,
      transactions: transactions || [],
      depositOrders,
      activeContractsCount: activeContractsList.filter((c: any) => c.status === "active").length,
      isProviderEnabled: razorpayProvider.isEnabled,
      isProviderConfigured: razorpayProvider.isConfigured,
      isFrozen: wallet.isFrozen,
    },
  };
}

/**
 * Requests a freelancer withdrawal with full double-entry validation
 */
export async function requestFreelancerWithdrawal(
  amount: number,
  payoutMethod: string,
  accountNumber: string,
  bankAccountId?: string
) {
  if (!isWalletEnabled()) {
    return { error: WALLET_DISABLED_ERROR };
  }

  const supabase = (await createClient()) as any;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to request a withdrawal." };
  }

  try {
    const result = await WithdrawalService.requestWithdrawal({
      userId: user.id,
      amount: Number(amount),
      bankAccountId: bankAccountId || undefined,
      accountDetails: !bankAccountId && accountNumber ? {
        accountHolderName: user.user_metadata?.full_name || "Freelancer Account",
        accountNumber: accountNumber,
        ifscCode: "HDFC0001234",
        bankName: payoutMethod === "bank_wire" ? "Bank Wire Transfer" : "National Bank",
        accountType: "savings",
      } : undefined,
    });

    revalidatePath("/dashboard/freelancer/earnings");
    revalidatePath("/dashboard/freelancer");

    return {
      error: null,
      refId: result.referenceId,
      newBalance: result.newAvailableBalance,
      isPendingProvider: !razorpayProvider.isEnabled,
      status: result.status,
    };
  } catch (err: any) {
    return { error: err.message || "Failed to submit withdrawal request." };
  }
}

/**
 * Creates a payment order for client milestone funding or wallet top-up
 */
export async function createPaymentOrder(input: {
  amount: number;
  orderType: "milestone_funding" | "wallet_deposit";
  milestoneId?: string;
  contractId?: string;
  currency?: SupportedCurrency;
  provider?: "manual_upi" | "razorpay";
}) {
  if (!isWalletEnabled()) {
    return { error: WALLET_DISABLED_ERROR };
  }

  const supabase = (await createClient()) as any;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to initiate payment." };
  }

  try {
    const order = await PaymentOrderService.createOrder({
      userId: user.id,
      orderType: input.orderType,
      amount: input.amount,
      currency: input.currency || DEFAULT_CURRENCY,
      provider: input.provider || "manual_upi",
      milestoneId: input.milestoneId,
      contractId: input.contractId,
    });

    return { error: null, data: order };
  } catch (err: any) {
    return { error: err.message || "Failed to create payment order." };
  }
}

/**
 * Submits bank UTR and optional screenshot for client manual UPI deposit verification
 */
export async function submitUtrVerification(input: {
  orderReference: string;
  utrNumber: string;
  screenshotUrl?: string;
  clientNotes?: string;
}) {
  if (!isWalletEnabled()) {
    return { error: WALLET_DISABLED_ERROR };
  }

  const supabase = (await createClient()) as any;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to submit payment verification." };
  }

  try {
    const res = await PaymentVerificationService.submitVerification({
      orderReference: input.orderReference,
      utrNumber: input.utrNumber,
      screenshotUrl: input.screenshotUrl,
      clientNotes: input.clientNotes,
      userId: user.id,
    });

    revalidatePath("/dashboard/client/billing");
    revalidatePath("/super-admin/finance");
    return { error: null, data: res };
  } catch (err: any) {
    return { error: err.message || "Failed to submit UTR verification." };
  }
}

/**
 * Retrieves manual UPI configuration details (UPI ID, QR URL, limits, etc.)
 */
export async function getManualUpiConfigAction() {
  try {
    const config = await manualUPIProvider.getUpiConfig();
    return { error: null, data: config };
  } catch (err: any) {
    return { error: err.message, data: null };
  }
}

/**
 * Funds an active milestone directly using available Client Wallet balance
 */
export async function fundMilestoneFromWallet(milestoneId: string) {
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

  // Verify client ownership profile
  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile?.id) {
    return { error: "Only registered hiring clients can fund milestones." };
  }

  // 1. Fetch milestone & verify contract ownership
  const { data: milestone, error: mErr } = await adminClient
    .from("milestones")
    .select("*, contracts(id, client_id, title)")
    .eq("id", milestoneId)
    .single();

  if (mErr || !milestone) {
    return { error: "Milestone not found." };
  }

  if (milestone.contracts?.client_id !== clientProfile.id) {
    return { error: "Unauthorized: You do not own this contract." };
  }

  if (["funded", "approved", "cancelled", "disputed"].includes(milestone.status)) {
    return { error: `Milestone is already in '${milestone.status}' status.` };
  }

  // Idempotency guard: prevent funding an already-funded milestone
  const existingFundingTxs = await fetchCompletedMilestoneFundingTxs(adminClient, {
    milestoneId,
  });
  const existingFunding = existingFundingTxs[0];

  if (existingFunding) {
    return { error: `Milestone is already funded in escrow (${existingFunding.reference_id}).` };
  }

  const amount = Number(milestone.amount);
  if (isNaN(amount) || amount <= 0) {
    return { error: "Invalid milestone amount." };
  }
  const currency = (milestone.currency || DEFAULT_CURRENCY) as SupportedCurrency;

  // 2. Check wallet available balance
  const wallet = await getOrCreateWallet(user.id, "client", currency);
  if (wallet.isFrozen) {
    return { error: "Your client wallet is frozen. Please contact administrative support." };
  }

  if (amount > wallet.availableBalance) {
    return {
      error: `Insufficient wallet balance. You have ${currency} ${wallet.availableBalance.toFixed(2)}, but milestone requires ${currency} ${amount.toFixed(2)}. Please add funds to your Client Wallet first.`,
      needsDeposit: true,
      requiredAmount: amount - wallet.availableBalance,
    };
  }

  // 3. Double-entry ledger: Debit client_wallet, Credit milestone_escrow
  const refId = `FUND-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  await executeLedgerTransaction({
    referenceId: refId,
    type: "milestone_funding",
    description: `Funded Milestone: "${milestone.title}" from Client Wallet`,
    currency,
    fromUserId: user.id,
    milestoneId: milestone.id,
    contractId: milestone.contract_id,
    entries: [
      {
        accountType: "client_wallet",
        accountId: user.id,
        entryType: "debit",
        amount,
        currency,
        description: `Wallet funds deducted for milestone escrow reservation`,
      },
      {
        accountType: "milestone_escrow",
        accountId: milestone.id,
        entryType: "credit",
        amount,
        currency,
        description: `Escrow reserved for milestone "${milestone.title}"`,
      },
    ],
  });

  // 4. Preserve submitted/revision workflow states if work was already submitted; otherwise set 'funded'
  if (!["submitted", "revision_requested"].includes(milestone.status)) {
    await adminClient
      .from("milestones")
      .update({
        status: "funded",
        updated_at: new Date().toISOString(),
      })
      .eq("id", milestone.id);
  }

  // 5. Update client wallet available -> reserved escrow
  const newAvailable = wallet.availableBalance - amount;
  const newReserved = wallet.reservedBalance + amount;
  await syncWalletBalances(user.id, "client", newAvailable, currency, {
    reserved: newReserved,
    spent: wallet.totalSpent,
  });

  revalidatePath("/dashboard/client/milestones");
  revalidatePath("/dashboard/client/contracts");
  revalidatePath(`/dashboard/client/contracts/${milestone.contract_id}`);
  revalidatePath(`/dashboard/freelancer/contracts/${milestone.contract_id}`);
  revalidatePath("/dashboard/client/billing");

  return { success: true, referenceId: refId, newAvailableBalance: newAvailable };
}
