/**
 * WEYVORA Refund Service
 * Authorized Refunds, Milestone Cancellation & Double-Entry Fund Restoration
 */

import { createAdminClient } from "@/lib/supabase/server";
import { SupportedCurrency, DEFAULT_CURRENCY, RefundRecord } from "../types";
import { executeLedgerTransaction } from "../ledger";
import { getOrCreateWallet, syncWalletBalances } from "../wallet";
import { isWalletEnabled, WALLET_DISABLED_ERROR } from "../featureFlags";

export interface ProcessRefundInput {
  milestoneId: string;
  clientId: string;
  amount?: number;
  reason: string;
  adminId?: string;
}

export class RefundService {
  /**
   * Processes an authorized refund for a funded milestone deliverable
   */
  public static async refundMilestoneFunds(input: ProcessRefundInput): Promise<RefundRecord> {
    if (!isWalletEnabled()) {
      throw new Error(WALLET_DISABLED_ERROR);
    }

    const adminClient = (await createAdminClient()) as any;

    // 1. Fetch milestone and contract
    const { data: milestone, error: mErr } = await adminClient
      .from("milestones")
      .select("*, contracts(client_id, freelancer_id, title)")
      .eq("id", input.milestoneId)
      .single();

    if (mErr || !milestone) {
      throw new Error("Milestone not found.");
    }

    if (milestone.status === "approved") {
      throw new Error("Cannot refund an approved and settled milestone. Must be addressed via formal dispute resolution.");
    }

    const refundAmount = Number(input.amount || milestone.amount);
    if (refundAmount <= 0 || refundAmount > Number(milestone.amount)) {
      throw new Error(`Invalid refund amount (${refundAmount}). Must be between 0 and milestone amount (${milestone.amount}).`);
    }

    const currency = (milestone.currency || DEFAULT_CURRENCY) as SupportedCurrency;
    const refundRef = `RFND-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // 2. Double-entry ledger:
    // Debit milestone_escrow, Credit client_wallet
    await executeLedgerTransaction({
      referenceId: refundRef,
      type: "refund",
      description: `Milestone Refund: "${milestone.title}" (${input.reason})`,
      currency,
      toUserId: input.clientId,
      milestoneId: milestone.id,
      contractId: milestone.contract_id,
      metadata: {
        refund_reason: input.reason,
        authorized_by_admin: input.adminId || null,
        original_milestone_status: milestone.status,
      },
      entries: [
        {
          accountType: "milestone_escrow",
          accountId: milestone.id,
          entryType: "debit",
          amount: refundAmount,
          currency,
          description: `Escrow commitment released for refund`,
        },
        {
          accountType: "client_wallet",
          accountId: input.clientId,
          entryType: "credit",
          amount: refundAmount,
          currency,
          description: `Client wallet credited with refunded milestone funds`,
        },
      ],
    });

    // 3. Update milestone status
    await adminClient
      .from("milestones")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", milestone.id);

    // 4. Update client wallet balance
    const clientWallet = await getOrCreateWallet(input.clientId, "client", currency);
    const newAvailable = clientWallet.availableBalance + refundAmount;
    const newReserved = Math.max(0, clientWallet.reservedBalance - refundAmount);

    await syncWalletBalances(input.clientId, "client", newAvailable, currency, {
      reserved: newReserved,
      spent: clientWallet.totalSpent,
    });

    // 5. Insert refund record
    try {
      await adminClient.from("refund_records").insert({
        refund_reference: refundRef,
        milestone_id: milestone.id,
        client_id: input.clientId,
        amount: refundAmount,
        currency,
        reason: input.reason,
        status: "completed",
        approved_by_admin_id: input.adminId || null,
      });
    } catch {
      // ignore if table not created
    }

    return {
      id: `rfnd-${Date.now()}`,
      refundReference: refundRef,
      milestoneId: milestone.id,
      clientId: input.clientId,
      amount: refundAmount,
      currency,
      reason: input.reason,
      status: "completed",
      createdAt: new Date().toISOString(),
    };
  }
}

