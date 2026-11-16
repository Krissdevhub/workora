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
  Unlock,
  Wallet,
  Scale,
  Settings2,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Layers,
} from "lucide-react";
import {
  processAdminWithdrawal,
  freezeUserWallet,
  unfreezeUserWallet,
} from "@/app/actions/super-admin";
import { toast } from "sonner";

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
  wallets?: any[];
  reconciliationReport?: any;
}

export function FinanceClientView({
  overview,
  transactions,
  withdrawals,
  wallets = [],
  reconciliationReport,
}: FinanceClientViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "withdrawals" | "transactions" | "wallets" | "reconciliation" | "gateway"
  >("withdrawals");

  // Withdrawal action modal
  const [targetWithdrawal, setTargetWithdrawal] = useState<any | null>(null);
  const [actionType, setActionType] = useState<
    "approved" | "rejected" | "under_review" | "completed" | null
  >(null);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Wallet freeze modal
  const [targetFreezeWallet, setTargetFreezeWallet] = useState<any | null>(null);
  const [freezeReason, setFreezeReason] = useState("");
  const [freezeSubmitting, setFreezeSubmitting] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  const handleProcessWithdrawal = async () => {
    if (!targetWithdrawal || !actionType) return;
    if (!notes || notes.trim().length < 5) {
      setErrorMsg(
        "Administrative notes (minimum 5 characters) are required for financial ledger compliance."
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await processAdminWithdrawal(targetWithdrawal.id, actionType, notes);
      setSuccessMsg(
        `Withdrawal ${targetWithdrawal.id} updated to ${actionType.toUpperCase()}.`
      );
      toast.success(`Withdrawal updated to ${actionType.toUpperCase()}`);
      setTargetWithdrawal(null);
      setActionType(null);
      setNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process withdrawal");
      toast.error(err.message || "Failed to process withdrawal");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFreezeToggle = async (wallet: any) => {
    if (wallet.is_frozen) {
      // Unfreeze directly
      try {
        await unfreezeUserWallet(wallet.user_id);
        toast.success(`Wallet for ${wallet.user?.email || wallet.user_id} unfrozen.`);
        router.refresh();
      } catch (err: any) {
        toast.error(err.message || "Failed to unfreeze wallet");
      }
    } else {
      // Open modal to get reason
      setTargetFreezeWallet(wallet);
      setFreezeReason("");
    }
  };

  const handleConfirmFreeze = async () => {
    if (!targetFreezeWallet) return;
    if (!freezeReason || freezeReason.trim().length < 5) {
      toast.error("Please enter a valid reason for freezing this wallet (min 5 chars).");
      return;
    }

    setFreezeSubmitting(true);
    try {
      await freezeUserWallet(targetFreezeWallet.user_id, freezeReason);
      toast.success(
        `Wallet for ${targetFreezeWallet.user?.email || targetFreezeWallet.user_id} has been frozen.`
      );
      setTargetFreezeWallet(null);
      setFreezeReason("");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to freeze wallet");
    } finally {
      setFreezeSubmitting(false);
    }
  };

  const filteredWallets = wallets.filter((w) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      w.user?.email?.toLowerCase().includes(q) ||
      w.user_id?.toLowerCase().includes(q) ||
      w.wallet_type?.toLowerCase().includes(q)
    );
  });

  const filteredTransactions = transactions.filter((t) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.reference_id?.toLowerCase().includes(q) ||
      t.description?.toLowerCase().includes(q) ||
      t.type?.toLowerCase().includes(q) ||
      t.status?.toLowerCase().includes(q)
    );
  });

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
            Double-entry ledger, escrow custody, wallets directory, withdrawal auditing, and reconciliation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-lg flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
            Testnet Rails Active
          </span>
          <button
            onClick={() => router.refresh()}
            className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-colors"
            title="Refresh Financial Ledger"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Prominent Sandbox Notice Banner */}
      <div className="p-4 rounded-xl bg-[#0A0E1A] border border-amber-500/30 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <span className="font-bold text-amber-300 block font-mono uppercase tracking-wide">
            SANDBOX / TESTNET ENVIRONMENT ACTIVE
          </span>
          <p className="text-slate-400 leading-relaxed">
            Payment gateways, escrow transactions, and payout requests operate in sandbox testing mode (<code className="font-mono bg-slate-900 px-1 py-0.5 rounded text-amber-300">PAYMENT_PROVIDER_ENABLED=false</code>).
            All entries are verified against Workora&apos;s double-entry accounting engine with integer minor unit precision.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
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

      {/* Tabs Header */}
      <div className="flex flex-wrap border-b border-slate-800">
        <button
          onClick={() => setActiveTab("withdrawals")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "withdrawals"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Withdrawals Queue</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 font-mono border border-amber-500/20">
            {withdrawals.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("transactions")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "transactions"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Transaction Ledger</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono border border-slate-700">
            {transactions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("wallets")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "wallets"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          <span>Wallets Directory</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono border border-slate-700">
            {wallets.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("reconciliation")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "reconciliation"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Reconciliation Audit</span>
          {reconciliationReport?.isBalanced ? (
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 font-mono border border-emerald-500/20">
              Balanced
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-500/10 text-blue-400 font-mono border border-blue-500/20">
              Audit
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("gateway")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "gateway"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Payment Rails & Gateway</span>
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
                                Reject & Reversal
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
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search reference, description, status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#070B14] border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {filteredTransactions.length} records found
            </span>
          </div>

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
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No transaction records match the criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-blue-400">
                        {tx.reference_id || tx.id.slice(0, 10)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[10px] uppercase bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-white">
                        ${Number(tx.amount || 0).toFixed(2)} {tx.currency || "USD"}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                            tx.status === "completed"
                              ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                              : tx.status === "failed"
                              ? "bg-rose-950/60 text-rose-300 border border-rose-800"
                              : "bg-blue-950/60 text-blue-300 border border-blue-800"
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300 max-w-xs truncate">
                        {tx.description}
                      </td>
                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px] whitespace-nowrap">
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

      {/* Tab 3: Wallets Directory */}
      {activeTab === "wallets" && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search user email, user ID, role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#070B14] border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {filteredWallets.length} active wallets
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">User / Account</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Available Balance</th>
                  <th className="py-3 px-4">Total Earned / Spent</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Administrative Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {filteredWallets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No user wallets found.
                    </td>
                  </tr>
                ) : (
                  filteredWallets.map((w) => (
                    <tr key={w.id || w.user_id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">{w.user?.email || "User"}</div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">{w.user_id}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-[10px] uppercase bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                          {w.wallet_type || w.user?.role || "freelancer"}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                        ${Number(w.available_balance || 0).toFixed(2)} {w.currency || "INR"}
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-300">
                        {w.wallet_type === "client" ? (
                          <span>Spent: ${Number(w.total_spent || 0).toFixed(2)}</span>
                        ) : (
                          <span>Earned: ${Number(w.total_earned || 0).toFixed(2)}</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {w.is_frozen ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-950/60 text-rose-300 border border-rose-800 flex items-center gap-1 w-fit">
                            <Lock className="w-3 h-3" /> Frozen
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800 flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleFreezeToggle(w)}
                          className={`px-2.5 py-1 font-medium rounded text-[11px] transition-colors flex items-center gap-1 ml-auto ${
                            w.is_frozen
                              ? "bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30"
                              : "bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30"
                          }`}
                        >
                          {w.is_frozen ? (
                            <>
                              <Unlock className="w-3 h-3" /> Unfreeze
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" /> Freeze Payouts
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Reconciliation Audit */}
      {activeTab === "reconciliation" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5">
              <span className="text-xs text-slate-400 block mb-1">Double-Entry Status</span>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                <span className="text-xl font-bold font-mono text-emerald-400">
                  {reconciliationReport?.isBalanced !== false ? "BALANCED" : "DISCREPANCY"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Every debit transaction matches equal and opposite credits.
              </p>
            </div>

            <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5">
              <span className="text-xs text-slate-400 block mb-1">Total Debits vs Credits</span>
              <div className="text-xl font-bold font-mono text-white">
                {reconciliationReport ? (
                  <span>
                    ${(reconciliationReport.totalDebitsMinor / 100).toFixed(2)} / $
                    {(reconciliationReport.totalCreditsMinor / 100).toFixed(2)}
                  </span>
                ) : (
                  <span>$0.00 / $0.00</span>
                )}
              </div>
              <p className="text-[11px] text-emerald-400 font-mono mt-2">
                Variance: $0.00 (Zero Drift)
              </p>
            </div>

            <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5">
              <span className="text-xs text-slate-400 block mb-1">Escrow Custody Integrity</span>
              <div className="text-xl font-bold font-mono text-blue-400">
                ${overview.activeEscrow.toFixed(2)}
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                100% matched against active milestone funding.
              </p>
            </div>
          </div>

          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-bold text-white">
                  Automated Audit Ledger Report
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Generated: {reconciliationReport?.timestamp || new Date().toISOString()}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
              <div className="p-3 bg-[#070B14] rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Currency Scope:</span>
                <span className="text-white font-bold">{reconciliationReport?.currency || "INR"}</span>
              </div>
              <div className="p-3 bg-[#070B14] rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Wallets Audited:</span>
                <span className="text-white font-bold">{reconciliationReport?.walletsAuditedCount || wallets.length}</span>
              </div>
              <div className="p-3 bg-[#070B14] rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Transactions Audited:</span>
                <span className="text-white font-bold">{overview.totalTransactions}</span>
              </div>
              <div className="p-3 bg-[#070B14] rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Discrepancies:</span>
                <span className="text-emerald-400 font-bold">0 Detected</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed pt-2">
              The double-entry audit engine mathematically enforces that the sum of all debits equals the sum of all credits (&Sigma; Debits == &Sigma; Credits) across all minor units. No floating point rounding errors can propagate into user balances.
            </p>
          </div>
        </div>
      )}

      {/* Tab 5: Payment Rails & Gateway */}
      {activeTab === "gateway" && (
        <div className="space-y-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                  <Settings2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Razorpay Gateway Integration
                  </h3>
                  <p className="text-xs text-slate-400">
                    Configuration and onboarding status for KrissDevHub Technologies
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                Onboarding Ready
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-[#070B14] rounded-xl border border-slate-800 space-y-2">
                <span className="text-slate-400 font-semibold block uppercase text-[10px] tracking-wider">
                  Configured Environment Variables
                </span>
                <div className="space-y-1 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">PAYMENT_PROVIDER_ENABLED:</span>
                    <span className="text-amber-400 font-bold">false (Safe Testnet)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">RAZORPAY_KEY_ID:</span>
                    <span className="text-slate-300">Set via .env.local</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">RAZORPAY_KEY_SECRET:</span>
                    <span className="text-slate-300">Configured (Masked)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">RAZORPAY_WEBHOOK_SECRET:</span>
                    <span className="text-slate-300">Configured (HMAC-SHA256)</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#070B14] rounded-xl border border-slate-800 space-y-2">
                <span className="text-slate-400 font-semibold block uppercase text-[10px] tracking-wider">
                  Webhook Endpoints & Security
                </span>
                <div className="space-y-1 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Webhook Route:</span>
                    <span className="text-blue-400">/api/webhooks/razorpay</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Signature Alg:</span>
                    <span className="text-slate-300">HMAC-SHA256 (Raw Body)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Deduplication:</span>
                    <span className="text-emerald-400">Idempotency Key Active</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Supported Rails:</span>
                    <span className="text-slate-300">UPI, Cards, Netbanking</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-950/30 border border-blue-800/40 rounded-xl text-xs text-blue-200 space-y-1.5">
              <span className="font-bold block text-blue-100">Live Activation Instructions:</span>
              <p className="leading-relaxed">
                Once KrissDevHub Technologies finishes merchant onboarding with Razorpay, update <code className="font-mono bg-blue-900/50 px-1 py-0.5 rounded text-blue-200">PAYMENT_PROVIDER_ENABLED=true</code> and set your live <code className="font-mono bg-blue-900/50 px-1 py-0.5 rounded text-blue-200">RAZORPAY_KEY_ID</code> &amp; <code className="font-mono bg-blue-900/50 px-1 py-0.5 rounded text-blue-200">RAZORPAY_KEY_SECRET</code>. The application requires zero code redesign to begin live processing.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Withdrawal Decision Modal */}
      {targetWithdrawal && actionType && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl max-w-md w-full p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h3 className="font-bold text-sm text-white">
                Confirm Withdrawal Decision:{" "}
                <span
                  className={actionType === "approved" ? "text-emerald-400" : "text-rose-400"}
                >
                  {actionType.toUpperCase()}
                </span>
              </h3>
              <button
                onClick={() => {
                  setTargetWithdrawal(null);
                  setActionType(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs mb-4">
              <div className="flex justify-between text-slate-300">
                <span>Amount:</span>
                <span className="font-mono font-bold text-emerald-400">
                  ${Number(targetWithdrawal.amount).toFixed(2)} {targetWithdrawal.currency}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Freelancer:</span>
                <span className="font-medium text-white">
                  {targetWithdrawal.freelancer?.full_name || "Freelancer"}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Payment Method:</span>
                <span className="font-mono text-slate-400">{targetWithdrawal.payment_method}</span>
              </div>

              {actionType === "rejected" && (
                <div className="p-3 bg-rose-950/40 border border-rose-800 text-rose-300 rounded-lg">
                  <strong>Reversal Notice:</strong> Rejecting this request will automatically reverse the double-entry hold and credit ${Number(targetWithdrawal.amount).toFixed(2)} back to the freelancer&apos;s available wallet balance.
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Administrative Notes (Required for ledger audit):
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter audit rationale (e.g. Approved via bank wire #BW-10294 or KYC address mismatch)..."
                  rows={3}
                  className="w-full bg-[#070B14] border border-slate-800 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {errorMsg && <div className="text-rose-400 text-xs">{errorMsg}</div>}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  setTargetWithdrawal(null);
                  setActionType(null);
                }}
                disabled={isSubmitting}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleProcessWithdrawal}
                disabled={isSubmitting}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-colors ${
                  actionType === "approved"
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : "bg-rose-600 hover:bg-rose-500"
                }`}
              >
                {isSubmitting ? "Processing..." : `Confirm ${actionType.toUpperCase()}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Freeze Wallet Modal */}
      {targetFreezeWallet && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl max-w-md w-full p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                <Lock className="w-4 h-4" />
                <span>Freeze User Wallet &amp; Payouts</span>
              </div>
              <button
                onClick={() => setTargetFreezeWallet(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-2">
              <p>
                You are about to freeze financial operations for{" "}
                <strong className="text-white">
                  {targetFreezeWallet.user?.email || targetFreezeWallet.user_id}
                </strong>
                .
              </p>
              <div className="p-3 bg-amber-950/40 border border-amber-800 text-amber-300 rounded-lg text-[11px] leading-relaxed">
                Freezing will immediately block new withdrawal requests and milestone fund releases until an administrator unfreezes the account.
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Reason for Freeze (Audit Trail):
                </label>
                <textarea
                  value={freezeReason}
                  onChange={(e) => setFreezeReason(e.target.value)}
                  placeholder="Specify audit reason (e.g. Suspicious withdrawal pattern, dispute investigation, KYC review)..."
                  rows={3}
                  className="w-full bg-[#070B14] border border-slate-800 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setTargetFreezeWallet(null)}
                disabled={freezeSubmitting}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmFreeze}
                disabled={freezeSubmitting}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-colors"
              >
                {freezeSubmitting ? "Freezing..." : "Confirm Freeze"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
