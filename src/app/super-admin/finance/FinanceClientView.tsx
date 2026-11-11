"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  FileCheck2,
  Lock,
} from "lucide-react";
import { processAdminWithdrawal } from "@/app/actions/super-admin";

interface FinanceClientViewProps {
  overview: {
    grossVolume: number;
    totalCommission: number;
    activeEscrow: number;
    totalTransactions: number;
    completedTransactions: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalAmount: number;
    totalLedgerEntries: number;
    isSandbox: boolean;
  };
  transactions: any[];
  withdrawals: any[];
}

export function FinanceClientView({ overview, transactions, withdrawals }: FinanceClientViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"withdrawals" | "transactions">("withdrawals");

  // Withdrawal action modal
  const [targetWithdrawal, setTargetWithdrawal] = useState<any | null>(null);
  const [actionType, setActionType] = useState<"approved" | "rejected" | "under_review" | "completed" | null>(null);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleProcessWithdrawal = async () => {
    if (!targetWithdrawal || !actionType) return;
    if (!notes || notes.trim().length < 5) {
      setErrorMsg("Administrative notes (minimum 5 characters) are required for financial ledger compliance.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await processAdminWithdrawal(targetWithdrawal.id, actionType, notes);
      setSuccessMsg(`Withdrawal ${targetWithdrawal.id} updated to ${actionType.toUpperCase()}.`);
      setTargetWithdrawal(null);
      setActionType(null);
      setNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process withdrawal");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
              Treasury & Settlements
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CreditCard className="h-6 w-6 text-blue-400" />
            Financial Control Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Escrow custody, platform commissions, withdrawal auditing, and ledger integrity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-lg flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
            Testnet Rails Active
          </span>
        </div>
      </div>

      {/* Prominent Sandbox Notice Banner */}
      <div className="p-4 rounded-xl bg-[#0A0E1A] border border-amber-500/30 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs">
          <span className="font-bold text-amber-300 block mb-0.5 font-mono uppercase tracking-wide">
            SANDBOX / TESTNET ENVIRONMENT ACTIVE
          </span>
          <span className="text-slate-400">
            Payment gateways, escrow transactions, and payout requests operate in sandbox testing mode.
            Milestone releases and withdrawal approvals update internal balances without live external banking transfers.
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400 font-medium">Gross Transaction Volume</div>
          <div className="mt-1.5 text-2xl font-bold text-white font-mono">
            ${overview.grossVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[10px] text-slate-500 font-mono">
            {overview.completedTransactions} settled transfers
          </div>
        </div>

        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400 font-medium">Platform Commission (5%)</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-400 font-mono">
            ${overview.totalCommission.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[10px] text-slate-500 font-mono">Automated fee retention</div>
        </div>

        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400 font-medium">Active Escrow Balance</div>
          <div className="mt-1.5 text-2xl font-bold text-blue-400 font-mono">
            ${overview.activeEscrow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[10px] text-slate-500 font-mono">Held in milestones pending release</div>
        </div>

        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400 font-medium">Pending Withdrawals</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-400 font-mono">
            ${overview.pendingWithdrawalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[10px] text-amber-400/80 font-mono font-medium">
            {overview.pendingWithdrawalsCount} requests awaiting audit
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab("withdrawals")}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "withdrawals"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <span>Withdrawals Queue</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 font-mono border border-amber-500/20">
            {withdrawals.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("transactions")}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "transactions"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <span>Transaction Ledger</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono border border-slate-700">
            {transactions.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Withdrawals Queue */}
      {activeTab === "withdrawals" && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Freelancer</th>
                  <th className="py-3 px-4">Requested Amount</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Audit Decisions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No withdrawal requests in queue.
                    </td>
                  </tr>
                ) : (
                  withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">
                          {w.freelancer?.full_name || "Freelancer"}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">{w.id}</div>
                      </td>

                      <td className="py-3 px-4 font-mono font-medium text-emerald-400">
                        ${Number(w.amount || 0).toFixed(2)} {w.currency}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-[10px] uppercase bg-slate-800 px-2 py-0.5 rounded text-slate-300 border border-slate-700">
                          {w.payment_method || "direct_deposit"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                            w.status === "approved" || w.status === "completed"
                              ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                              : w.status === "rejected"
                              ? "bg-rose-950/60 text-rose-300 border border-rose-800"
                              : "bg-amber-950/60 text-amber-300 border border-amber-800"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {new Date(w.created_at).toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {w.status === "pending" || w.status === "under_review" ? (
                            <>
                              <button
                                onClick={() => {
                                  setTargetWithdrawal(w);
                                  setActionType("approved");
                                  setNotes("");
                                }}
                                className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium rounded text-[11px] transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  setTargetWithdrawal(w);
                                  setActionType("rejected");
                                  setNotes("");
                                }}
                                className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-medium rounded text-[11px] transition-colors"
                              >
                                Reject & Refund
                              </button>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">Settled</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Transaction Ledger */}
      {activeTab === "transactions" && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Tx Reference</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No transaction records in ledger.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-blue-400">
                        {tx.reference_id}
                      </td>

                      <td className="py-3 px-4 font-mono text-[10px] uppercase">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {tx.type}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono font-medium text-white">
                        ${Number(tx.amount || 0).toFixed(2)} {tx.currency}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-800">
                          {tx.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-400 truncate max-w-xs">
                        {tx.description || "N/A"}
                      </td>

                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Withdrawal Decision Modal */}
      {targetWithdrawal && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">
              Audit Withdrawal Request
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Amount: <span className="font-bold text-emerald-400">${targetWithdrawal.amount} {targetWithdrawal.currency}</span>
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400">Decision: </span>
                <span className="font-mono font-bold uppercase text-blue-400">{actionType}</span>
              </div>

              {actionType === "rejected" && (
                <p className="text-amber-300 text-[11px] bg-amber-950/40 border border-amber-800/60 p-2.5 rounded-lg">
                  Note: Rejecting this request will automatically credit ${targetWithdrawal.amount} back to the freelancer&apos;s available balance.
                </p>
              )}

              <div>
                <label className="block text-slate-400 mb-1">
                  Mandatory Audit Notes:
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Banking trace, risk audit, or rejection explanation..."
                  className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 font-mono"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setTargetWithdrawal(null)}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProcessWithdrawal}
                disabled={isSubmitting}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors ${
                  actionType === "rejected"
                    ? "bg-rose-600 hover:bg-rose-500"
                    : "bg-blue-600 hover:bg-blue-500"
                }`}
              >
                {isSubmitting ? "Committing..." : "Commit Decision"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
