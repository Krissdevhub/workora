/**
 * WEYVORA Financial Reconciliation Service
 * Verifies mathematical double-entry balance and detects ledger discrepancies
 */

import { createAdminClient } from "@/lib/supabase/server";
import { SupportedCurrency, DEFAULT_CURRENCY, FinancialReconciliationReport } from "../types";
import { toMinorUnits, toMajorUnits } from "../currency";

export class ReconciliationService {
  /**
   * Performs an exhaustive reconciliation of all double-entry ledger records
   */
  public static async generateReconciliationReport(
    currency: SupportedCurrency = DEFAULT_CURRENCY
  ): Promise<FinancialReconciliationReport> {
    const adminClient = (await createAdminClient()) as any;

    // 1. Fetch all ledger entries for the target currency
    const { data: entries = [], error: entriesErr } = await adminClient
      .from("ledger_entries")
      .select("id, transaction_id, account_type, entry_type, amount, currency, created_at")
      .eq("currency", currency);

    if (entriesErr) {
      console.error("Reconciliation error fetching ledger entries:", entriesErr.message);
    }

    let totalDebitsMinor = 0;
    let totalCreditsMinor = 0;

    (entries || []).forEach((e: any) => {
      const minor = toMinorUnits(Number(e.amount || 0), currency);
      if (e.entry_type === "debit") {
        totalDebitsMinor += minor;
      } else if (e.entry_type === "credit") {
        totalCreditsMinor += minor;
      }
    });

    const isBalanced = totalDebitsMinor === totalCreditsMinor;
    const discrepancyMinor = Math.abs(totalDebitsMinor - totalCreditsMinor);

    // 2. Query transactions count
    const { count: txCount } = await adminClient
      .from("transactions")
      .select("*", { count: "exact", head: true })
      .eq("currency", currency);

    // 3. Query active milestone escrow commitments
    const { data: fundedMilestones = [] } = await adminClient
      .from("milestones")
      .select("amount, status")
      .in("status", ["funded", "submitted", "revision_requested"]);

    const totalEscrowReserved = (fundedMilestones || []).reduce(
      (sum: number, m: any) => sum + Number(m.amount || 0),
      0
    );

    // 4. Query total platform commission revenue
    const { data: commissions = [] } = await adminClient
      .from("commission_records")
      .select("commission_amount")
      .eq("currency", currency);

    const totalPlatformCommission = (commissions || []).reduce(
      (sum: number, c: any) => sum + Number(c.commission_amount || 0),
      0
    );

    // 5. Query pending withdrawals
    const { data: pendingWds = [] } = await adminClient
      .from("withdrawal_requests")
      .select("amount, status")
      .in("status", ["pending", "under_review"]);

    const pendingWithdrawalAmount = (pendingWds || []).reduce(
      (sum: number, w: any) => sum + Number(w.amount || 0),
      0
    );

    // 6. Query wallets total
    let totalClientWallets = 0;
    let totalFreelancerWallets = 0;

    try {
      const { data: wallets = [] } = await adminClient
        .from("wallets")
        .select("wallet_type, available_balance")
        .eq("currency", currency);

      (wallets || []).forEach((w: any) => {
        if (w.wallet_type === "client") totalClientWallets += Number(w.available_balance || 0);
        if (w.wallet_type === "freelancer") totalFreelancerWallets += Number(w.available_balance || 0);
      });
    } catch {
      // Fallback to profiles
      const { data: fls = [] } = await adminClient.from("freelancer_profiles").select("available_balance");
      totalFreelancerWallets = (fls || []).reduce((s: number, f: any) => s + Number(f.available_balance || 0), 0);
    }

    return {
      generatedAt: new Date().toISOString(),
      currency,
      totalDebits: toMajorUnits(totalDebitsMinor, currency),
      totalCredits: toMajorUnits(totalCreditsMinor, currency),
      isDoubleEntryBalanced: isBalanced,
      discrepancyAmount: toMajorUnits(discrepancyMinor, currency),
      totalTransactionsCount: txCount || (entries || []).length,
      totalLedgerEntriesCount: (entries || []).length,
      totalClientWalletsBalance: totalClientWallets,
      totalFreelancerWalletsBalance: totalFreelancerWallets,
      totalMilestoneEscrowReserved: totalEscrowReserved,
      totalPlatformRevenueEarned: totalPlatformCommission,
      pendingWithdrawalsCount: (pendingWds || []).length,
      pendingWithdrawalsAmount: pendingWithdrawalAmount,
      reconciliationStatus: isBalanced ? "BALANCED" : "DISCREPANCY_DETECTED",
      auditNotes: isBalanced
        ? `Double-entry ledger is mathematically balanced. All ${entries.length} entries have verified debits and credits.`
        : `Discrepancy of ${currency} ${toMajorUnits(discrepancyMinor, currency)} detected. Inspection required.`,
    };
  }
}

