/**
 * WEYVORA Withdrawal & Bank Account Service
 * Governs freelancer payout requests, threshold validation, double-entry clearing, and bank details
 */

import { createAdminClient } from "@/lib/supabase/server";
import { SupportedCurrency, DEFAULT_CURRENCY, BankAccountRecord } from "../types";
import { getMinimumWithdrawal } from "../currency";
import { executeLedgerTransaction } from "../ledger";
import { getOrCreateWallet, syncWalletBalances } from "../wallet";
import { isWalletEnabled, WALLET_DISABLED_ERROR } from "../featureFlags";

export interface RequestWithdrawalInput {
  userId: string;
  amount: number;
  currency?: SupportedCurrency;
  bankAccountId?: string;
  accountDetails?: {
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    accountType?: "savings" | "current";
  };
}

export class WithdrawalService {
  /**
   * Submits an atomic withdrawal request and locks funds in payout_clearing
   */
  public static async requestWithdrawal(input: RequestWithdrawalInput) {
    if (!isWalletEnabled()) {
      throw new Error(WALLET_DISABLED_ERROR);
    }

    const adminClient = (await createAdminClient()) as any;
    const currency = input.currency || DEFAULT_CURRENCY;
    const amount = Number(input.amount);

    if (isNaN(amount) || amount <= 0) {
      throw new Error("Withdrawal amount must be a valid number greater than zero.");
    }

    // 1. Minimum withdrawal validation
    const minThreshold = getMinimumWithdrawal(currency);
    if (amount < minThreshold) {
      throw new Error(`Minimum withdrawal threshold for ${currency} is ${currency === "INR" ? "₹" : "$"}${minThreshold}.`);
    }

    // 2. Fetch freelancer profile & wallet
    const wallet = await getOrCreateWallet(input.userId, "freelancer", currency);
    if (wallet.isFrozen) {
      throw new Error(`Your wallet is currently frozen: ${wallet.freezeReason || "Contact compliance support."}`);
    }

    if (amount > wallet.availableBalance) {
      throw new Error(
        `Requested withdrawal (${currency} ${amount.toFixed(2)}) exceeds your available balance of ${currency} ${wallet.availableBalance.toFixed(2)}.`
      );
    }

    // 3. Resolve bank account details
    let bankInfo: any = null;
    if (input.bankAccountId) {
      const { data: bAcc } = await adminClient
        .from("bank_accounts")
        .select("*")
        .eq("id", input.bankAccountId)
        .eq("user_id", input.userId)
        .maybeSingle();

      if (bAcc) {
        bankInfo = {
          bank_account_id: bAcc.id,
          account_holder_name: bAcc.account_holder_name,
          account_number_last4: bAcc.account_number_last4,
          ifsc_code: bAcc.ifsc_code,
          bank_name: bAcc.bank_name,
          account_type: bAcc.account_type,
        };
      }
    }

    if (!bankInfo && input.accountDetails) {
      const last4 = input.accountDetails.accountNumber.slice(-4);
      bankInfo = {
        account_holder_name: input.accountDetails.accountHolderName,
        account_number_last4: last4,
        ifsc_code: input.accountDetails.ifscCode.toUpperCase().trim(),
        bank_name: input.accountDetails.bankName,
        account_type: input.accountDetails.accountType || "savings",
      };

      // Save to bank_accounts table for future reuse
      try {
        await adminClient.from("bank_accounts").insert({
          user_id: input.userId,
          account_holder_name: bankInfo.account_holder_name,
          account_number_last4: last4,
          ifsc_code: bankInfo.ifsc_code,
          bank_name: bankInfo.bank_name,
          account_type: bankInfo.account_type,
          verification_status: "verified",
          is_default: true,
        });
      } catch {
        // ignore if table not present
      }
    }

    if (!bankInfo) {
      throw new Error("Bank account details are required to process your withdrawal.");
    }

    // 4. Double-entry ledger: Debit freelancer_wallet, Credit payout_clearing
    const refId = `WD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const ledgerRes = await executeLedgerTransaction({
      referenceId: refId,
      type: "withdrawal",
      description: `Disbursement to ${bankInfo.bank_name} (...${bankInfo.account_number_last4})`,
      currency,
      fromUserId: input.userId,
      metadata: {
        bank_info: bankInfo,
        withdrawal_type: "bank_transfer",
      },
      entries: [
        {
          accountType: "freelancer_wallet",
          accountId: input.userId,
          entryType: "debit",
          amount,
          currency,
          description: `Freelancer payout request deduction`,
        },
        {
          accountType: "payout_clearing",
          accountId: "bank_settlement_rail",
          entryType: "credit",
          amount,
          currency,
          description: `Funds committed to payout clearing rail`,
        },
      ],
    });

    // 5. Deduct from available balance
    const newAvailable = Math.max(0, wallet.availableBalance - amount);
    await syncWalletBalances(input.userId, "freelancer", newAvailable, currency, {
      earned: wallet.totalEarned,
      withdrawn: wallet.totalWithdrawn,
    });

    // 6. Record in withdrawal_requests table
    const { data: flProfile } = await adminClient
      .from("freelancer_profiles")
      .select("id")
      .eq("user_id", input.userId)
      .maybeSingle();

    if (flProfile) {
      await adminClient.from("withdrawal_requests").insert({
        freelancer_id: flProfile.id,
        amount,
        currency,
        payment_method: "bank_transfer",
        payment_details: bankInfo,
        status: "pending",
        admin_notes: `Queued via Double-Entry Ledger (${refId}). Awaiting Super Admin / Gateway batch disburse.`,
      });
    }

    return {
      success: true,
      referenceId: refId,
      amount,
      currency,
      newAvailableBalance: newAvailable,
      status: "pending",
    };
  }

  /**
   * Processes a withdrawal decision by Super Admin
   */
  public static async processWithdrawalDecision(
    withdrawalRequestId: string,
    action: "approved" | "completed" | "rejected" | "under_review",
    adminNotes: string,
    adminId: string
  ) {
    if (!isWalletEnabled()) {
      throw new Error(WALLET_DISABLED_ERROR);
    }

    const adminClient = (await createAdminClient()) as any;

    const { data: wd, error: wdErr } = await adminClient
      .from("withdrawal_requests")
      .select("*, freelancer:freelancer_profiles(id, user_id, available_balance)")
      .eq("id", withdrawalRequestId)
      .single();

    if (wdErr || !wd) {
      throw new Error("Withdrawal request not found.");
    }

    if (wd.status === "completed" || wd.status === "rejected") {
      throw new Error(`Cannot modify withdrawal already in '${wd.status}' state.`);
    }

    const updates: any = {
      status: action,
      admin_notes: adminNotes || wd.admin_notes,
      updated_at: new Date().toISOString(),
    };

    if (action === "completed" || action === "approved") {
      updates.processed_at = new Date().toISOString();
    }

    await adminClient
      .from("withdrawal_requests")
      .update(updates)
      .eq("id", withdrawalRequestId);

    // If REJECTED: Reverse double-entry ledger!
    // Debit payout_clearing, Credit freelancer_wallet
    if (action === "rejected" && wd.freelancer?.user_id) {
      const amount = Number(wd.amount);
      const currency = (wd.currency || DEFAULT_CURRENCY) as SupportedCurrency;

      await executeLedgerTransaction({
        type: "withdrawal_reversal",
        description: `Withdrawal Reversal: ${adminNotes || "Request rejected by administrator"}`,
        currency,
        toUserId: wd.freelancer.user_id,
        metadata: {
          original_withdrawal_id: withdrawalRequestId,
          reversal_reason: adminNotes,
          processed_by_admin: adminId,
        },
        entries: [
          {
            accountType: "payout_clearing",
            accountId: "bank_settlement_rail",
            entryType: "debit",
            amount,
            currency,
            description: `Payout clearing liability released back to freelancer`,
          },
          {
            accountType: "freelancer_wallet",
            accountId: wd.freelancer.user_id,
            entryType: "credit",
            amount,
            currency,
            description: `Freelancer available balance restored from rejected withdrawal`,
          },
        ],
      });

      // Restore available balance
      const wallet = await getOrCreateWallet(wd.freelancer.user_id, "freelancer", currency);
      await syncWalletBalances(
        wd.freelancer.user_id,
        "freelancer",
        wallet.availableBalance + amount,
        currency,
        { earned: wallet.totalEarned }
      );
    }

    return { success: true, status: action };
  }

  /**
   * Retrieves all bank accounts for a user
   */
  public static async getUserBankAccounts(userId: string): Promise<BankAccountRecord[]> {
    const adminClient = (await createAdminClient()) as any;
    try {
      const { data = [] } = await adminClient
        .from("bank_accounts")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false });

      return (data || []).map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        accountHolderName: row.account_holder_name,
        accountNumberLast4: row.account_number_last4,
        ifscCode: row.ifsc_code,
        bankName: row.bank_name,
        accountType: row.account_type,
        verificationStatus: row.verification_status,
        isDefault: Boolean(row.is_default),
        createdAt: row.created_at,
      }));
    } catch {
      return [];
    }
  }
}

