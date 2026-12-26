/**
 * Workora Payment Verification Service
 * Handles Manual UPI payment submission, duplicate UTR prevention, Super Admin verification,
 * 5% deposit platform fee deduction, and double-entry ledger settlement.
 */

import { createAdminClient } from "@/lib/supabase/server";
import { executeLedgerTransaction } from "../ledger";
import { getOrCreateWallet, syncWalletBalances } from "../wallet";
import {
  calculateDepositFee,
  getConfiguredDepositFeePercentage,
  getConfiguredDepositFeeRefundPolicy,
} from "../commission";
import { SupportedCurrency, DEFAULT_CURRENCY, PaymentOrderRecord } from "../types";
import { toMinorUnits } from "../currency";

export interface SubmitPaymentVerificationInput {
  orderReference: string;
  utrNumber: string;
  screenshotUrl?: string;
  clientNotes?: string;
  userId: string;
}

export interface ReviewPaymentInput {
  orderReference: string;
  action: "approve" | "reject";
  adminNotes: string;
  adminId: string;
  forceCredit?: boolean;
}

export class PaymentVerificationService {
  /**
   * Submits a client's 12-digit bank UTR and optional screenshot for administrative verification.
   * Strictly prevents duplicate UTR submissions across the platform.
   */
  public static async submitVerification(input: SubmitPaymentVerificationInput) {
    const adminClient = (await createAdminClient()) as any;
    const cleanUtr = (input.utrNumber || "").trim().toUpperCase();

    if (!cleanUtr || cleanUtr.length < 6) {
      throw new Error("A valid bank UTR / Reference number (minimum 6 characters) is required.");
    }

    // 1. DUPLICATE UTR PREVENTION
    // Check if this UTR has already been submitted on any payment order (except rejected ones)
    try {
      const { data: duplicateOrder } = await adminClient
        .from("payment_orders")
        .select("id, order_reference, status, utr_number")
        .eq("utr_number", cleanUtr)
        .neq("status", "rejected")
        .neq("order_reference", input.orderReference)
        .maybeSingle();

      if (duplicateOrder) {
        throw new Error(
          `Duplicate UTR detected. The reference '${cleanUtr}' has already been submitted for payment order ${duplicateOrder.order_reference}. Replay submissions are strictly blocked.`
        );
      }
    } catch (err: any) {
      if (err.message && err.message.includes("Duplicate UTR detected")) {
        throw err;
      }
      // If table doesn't have utr_number yet, check transactions metadata
    }

    // Check transactions table for duplicate reference
    try {
      const { data: duplicateTx } = await adminClient
        .from("transactions")
        .select("id, reference_id")
        .eq("reference_id", cleanUtr)
        .maybeSingle();

      if (duplicateTx) {
        throw new Error(
          `Duplicate UTR detected. Reference '${cleanUtr}' has already been recorded in the platform ledger.`
        );
      }
    } catch (err: any) {
      if (err.message && err.message.includes("Duplicate UTR detected")) {
        throw err;
      }
    }

    // 2. Fetch the target payment order
    const { data: order, error: orderErr } = await adminClient
      .from("payment_orders")
      .select("*")
      .eq("order_reference", input.orderReference)
      .eq("user_id", input.userId)
      .maybeSingle();

    if (orderErr || !order) {
      throw new Error(`Payment request '${input.orderReference}' not found.`);
    }

    if (order.status === "paid" || order.status === "verified") {
      throw new Error("This payment order has already been verified and settled.");
    }

    // 3. Update order to pending_verification
    const existingMeta = order.metadata || {};
    const updatedMeta = {
      ...existingMeta,
      client_notes: input.clientNotes || null,
      submitted_at: new Date().toISOString(),
      raw_utr: cleanUtr,
    };

    const updatePayload: any = {
      status: "pending_verification",
      utr_number: cleanUtr,
      screenshot_url: input.screenshotUrl || null,
      metadata: updatedMeta,
      updated_at: new Date().toISOString(),
    };

    const { error: updateErr } = await adminClient
      .from("payment_orders")
      .update(updatePayload)
      .eq("id", order.id);

    if (updateErr) {
      console.warn("Could not update payment_orders:", updateErr.message);
    }

    // Also update transaction status if exists
    try {
      await adminClient
        .from("transactions")
        .update({
          status: "pending_verification",
          metadata: { ...existingMeta, utr_number: cleanUtr },
        })
        .eq("reference_id", input.orderReference);
    } catch {
      // ignore
    }

    return {
      success: true,
      orderReference: input.orderReference,
      utrNumber: cleanUtr,
      status: "pending_verification",
      message: "Payment receipt submitted successfully. Queued for Super Admin audit against bank records.",
    };
  }

  /**
   * Super Admin reviews and verifies payment receipt against actual bank records.
   * On approval: Deducts 5% platform fee, credits 95% to client wallet, and executes double-entry ledger settlement.
   * Never credits a wallet based solely on screenshot without authorized administrative sign-off.
   */
  public static async reviewPayment(input: ReviewPaymentInput) {
    const adminClient = (await createAdminClient()) as any;

    if (!input.adminNotes || input.adminNotes.trim().length < 5) {
      throw new Error("Administrative audit notes (minimum 5 characters) are required for ledger compliance.");
    }

    // 1. Fetch target order
    const { data: order, error: orderErr } = await adminClient
      .from("payment_orders")
      .select("*")
      .eq("order_reference", input.orderReference)
      .maybeSingle();

    if (orderErr || !order) {
      throw new Error(`Payment order '${input.orderReference}' not found.`);
    }

    if (order.status === "paid" || order.status === "verified") {
      throw new Error(`Payment order '${input.orderReference}' is already settled.`);
    }

    const paymentAmount = Number(order.amount);
    const currency = (order.currency || DEFAULT_CURRENCY) as SupportedCurrency;

    // 2. Handle Rejection
    if (input.action === "reject") {
      await adminClient
        .from("payment_orders")
        .update({
          status: "rejected",
          rejection_reason: input.adminNotes,
          verified_by: input.adminId,
          verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id);

      try {
        await adminClient
          .from("transactions")
          .update({
            status: "failed",
            description: `Payment rejected by admin audit: ${input.adminNotes}`,
          })
          .eq("reference_id", input.orderReference);
      } catch {
        // ignore
      }

      return {
        success: true,
        action: "rejected",
        orderReference: input.orderReference,
        rejectionReason: input.adminNotes,
      };
    }

    // 3. Handle Approval & 5% Platform Fee Deduction
    // Calculate 5% fee and 95% net wallet credit in integer minor units (paise)
    const configuredFeePercentage = await getConfiguredDepositFeePercentage();
    const feeCalculation = calculateDepositFee(paymentAmount, configuredFeePercentage, currency);

    const feeAmount = feeCalculation.platformFee;
    const netCreditAmount = feeCalculation.netWalletCredit;
    const paymentMinor = feeCalculation.paymentAmountMinor;
    const feeMinor = feeCalculation.platformFeeMinor;
    const netCreditMinor = feeCalculation.netWalletCreditMinor;

    // 4. Fetch or initialize wallet BEFORE inserting deposit ledger entry to prevent double-counting
    const wallet = await getOrCreateWallet(order.user_id, "client", currency);

    // 5. ATOMIC DOUBLE-ENTRY SETTLEMENT
    // Debit: payment_gateway (manual_upi_collection) for full payment amount (e.g. ₹1,000)
    // Credit: client_wallet for net credit (e.g. ₹950)
    // Credit: platform_revenue for platform fee (e.g. ₹50)
    // sum(Debits) == sum(Credits) -> 100,000 == 95,000 + 5,000 -> 100% Balanced!
    const ledgerTx = await executeLedgerTransaction({
      type: "deposit",
      description: `Manual UPI Wallet Deposit (${input.orderReference}) - UTR: ${order.utr_number || "DIRECT"}`,
      currency,
      fromUserId: order.user_id,
      toUserId: order.user_id,
      metadata: {
        order_reference: input.orderReference,
        utr_number: order.utr_number,
        admin_id: input.adminId,
        admin_notes: input.adminNotes,
        gross_amount: paymentAmount,
        platform_fee: feeAmount,
        net_credit: netCreditAmount,
        fee_percentage: configuredFeePercentage,
        provider: order.provider || "manual_upi",
        legal_custody_disclaimer:
          "Internal ledger settlement recorded. Stored-value wallet activation subject to regulatory compliance.",
      },
      entries: [
        {
          accountType: "payment_gateway",
          accountId: "manual_upi_collection",
          entryType: "debit",
          amount: paymentAmount,
          amountMinor: paymentMinor,
          currency,
          description: `UPI Inbound Bank Receipt (UTR: ${order.utr_number || "DIRECT"})`,
        },
        {
          accountType: "client_wallet",
          accountId: order.user_id,
          entryType: "credit",
          amount: netCreditAmount,
          amountMinor: netCreditMinor,
          currency,
          description: `Client wallet net credit (after ${configuredFeePercentage}% platform fee)`,
        },
        {
          accountType: "platform_revenue",
          accountId: "platform",
          entryType: "credit",
          amount: feeAmount,
          amountMinor: feeMinor,
          currency,
          description: `Workora platform deposit fee (${configuredFeePercentage}%)`,
        },
      ],
    });

    // 6. Update client wallet balance
    const newAvailable = wallet.availableBalance + netCreditAmount;
    const newDeposited = wallet.totalDeposited + paymentAmount;
    const newPlatformFees = (wallet.totalPlatformFees || 0) + feeAmount;

    await syncWalletBalances(order.user_id, "client", newAvailable, currency, {
      spent: wallet.totalSpent,
      deposited: newDeposited,
      platformFees: newPlatformFees,
    });

    // 7. Update payment order status to verified / paid
    await adminClient
      .from("payment_orders")
      .update({
        status: "verified",
        fee_amount: feeAmount,
        fee_minor: feeMinor,
        net_amount: netCreditAmount,
        net_minor: netCreditMinor,
        verified_by: input.adminId,
        verified_at: new Date().toISOString(),
        verification_notes: input.adminNotes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id);

    return {
      success: true,
      action: "approved",
      orderReference: input.orderReference,
      paymentAmount,
      platformFee: feeAmount,
      walletCredit: netCreditAmount,
      currency,
      transactionId: ledgerTx.transactionId,
      newAvailableBalance: newAvailable,
    };
  }

  /**
   * Processes a refund or reversal of a wallet deposit according to admin-configured refund policy.
   * If deposit_fee_refundable is true: Full payment is refunded (Wallet debited 95%, Platform Revenue debited 5%).
   * If deposit_fee_refundable is false: Only net credit is refunded (Wallet debited 95%, Fee retained in Platform Revenue).
   */
  public static async refundDeposit(orderReference: string, reason: string, adminId: string) {
    const adminClient = (await createAdminClient()) as any;

    const { data: order } = await adminClient
      .from("payment_orders")
      .select("*")
      .eq("order_reference", orderReference)
      .maybeSingle();

    if (!order) throw new Error(`Payment order '${orderReference}' not found.`);
    if (order.status !== "verified" && order.status !== "paid") {
      throw new Error(`Only verified/paid payment orders can be refunded.`);
    }

    const currency = (order.currency || DEFAULT_CURRENCY) as SupportedCurrency;
    const paymentAmount = Number(order.amount);
    const feeAmount = Number(order.fee_amount || Math.round(paymentAmount * 0.05));
    const netCredit = Number(order.net_amount || (paymentAmount - feeAmount));

    const isFeeRefundable = await getConfiguredDepositFeeRefundPolicy();

    // Check client wallet has sufficient balance to revoke
    const wallet = await getOrCreateWallet(order.user_id, "client", currency);
    if (wallet.availableBalance < netCredit) {
      throw new Error(
        `Insufficient client wallet balance to reverse deposit. Available: ${wallet.availableBalance}, Required: ${netCredit}. Funds may already be committed in milestones.`
      );
    }

    const netCreditMinor = toMinorUnits(netCredit, currency);
    const feeMinor = toMinorUnits(feeAmount, currency);
    const paymentMinor = toMinorUnits(paymentAmount, currency);

    // Double-entry refund reversal
    const entries: any[] = [
      {
        accountType: "client_wallet",
        accountId: order.user_id,
        entryType: "debit",
        amount: netCredit,
        amountMinor: netCreditMinor,
        currency,
        description: `Deposit Refund: Debit client wallet`,
      },
    ];

    if (isFeeRefundable) {
      // Platform fee also refunded to client
      entries.push({
        accountType: "platform_revenue",
        accountId: "platform",
        entryType: "debit",
        amount: feeAmount,
        amountMinor: feeMinor,
        currency,
        description: `Deposit Refund: Reverse platform fee`,
      });
      entries.push({
        accountType: "payment_gateway",
        accountId: "manual_upi_collection",
        entryType: "credit",
        amount: paymentAmount,
        amountMinor: paymentMinor,
        currency,
        description: `Deposit Refund: Full disbursement to client`,
      });
    } else {
      // Platform fee retained; only net wallet credit refunded
      entries.push({
        accountType: "payment_gateway",
        accountId: "manual_upi_collection",
        entryType: "credit",
        amount: netCredit,
        amountMinor: netCreditMinor,
        currency,
        description: `Deposit Refund: Net funds disbursement to client`,
      });
    }

    const ledgerTx = await executeLedgerTransaction({
      type: "refund",
      description: `Deposit Reversal (${orderReference}): ${reason}`,
      currency,
      fromUserId: order.user_id,
      metadata: {
        order_reference: orderReference,
        reason,
        admin_id: adminId,
        is_fee_refundable: isFeeRefundable,
        refunded_net_credit: netCredit,
        refunded_fee: isFeeRefundable ? feeAmount : 0,
      },
      entries,
    });

    // Update wallet balance
    const newAvailable = Math.max(0, wallet.availableBalance - netCredit);
    await syncWalletBalances(order.user_id, "client", newAvailable, currency, {
      spent: wallet.totalSpent,
    });

    // Update order status
    await adminClient
      .from("payment_orders")
      .update({
        status: "refunded",
        rejection_reason: `Refunded by admin: ${reason}`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id);

    return {
      success: true,
      orderReference,
      refundedAmount: isFeeRefundable ? paymentAmount : netCredit,
      isFeeRefunded: isFeeRefundable,
      newAvailableBalance: newAvailable,
      transactionId: ledgerTx.transactionId,
    };
  }

  /**
   * Retrieves payment requests for Super Admin audit queue
   */
  public static async getPaymentRequests(filters: {
    status?: string;
    limit?: number;
    offset?: number;
  } = {}) {
    const adminClient = (await createAdminClient()) as any;
    const limit = filters.limit || 50;
    const offset = filters.offset || 0;

    let query = adminClient
      .from("payment_orders")
      .select("*, user:users(id, email, role)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    const { data: orders = [], count, error } = await query;
    if (error) {
      console.warn("Could not query payment_orders:", error.message);
      return { orders: [], count: 0 };
    }

    return { orders: orders || [], count: count || 0 };
  }
}

