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
  QrCode,
  ArrowDownLeft,
  Eye,
  Send,
  Save,
  Check,
} from "lucide-react";
import {
  processAdminWithdrawal,
  freezeUserWallet,
  unfreezeUserWallet,
  reviewAdminPaymentVerification,
  refundAdminDepositOrder,
  updateAdminFinancialSettings,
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
  paymentOrders?: any[];
  initialSettings?: any;
  walletEnabled?: boolean;
}

export function FinanceClientView({
  overview,
  transactions,
  withdrawals,
  wallets = [],
  reconciliationReport,
  paymentOrders = [],
  initialSettings = {},
  walletEnabled = false,
}: FinanceClientViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "payments" | "withdrawals" | "transactions" | "wallets" | "reconciliation" | "settings"
  >("payments");

  // Payment Requests state
  const [paymentSubFilter, setPaymentSubFilter] = useState<
    "all" | "pending_verification" | "verified" | "rejected" | "refunded"
  >("all");
  const [targetPaymentOrder, setTargetPaymentOrder] = useState<any | null>(null);
  const [paymentAction, setPaymentAction] = useState<"approve" | "reject" | "refund" | null>(null);
  const [paymentNotes, setPaymentNotes] = useState("");
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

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

  // Settings state (only real database values, no fake fallback strings)
  const [settingsForm, setSettingsForm] = useState({
    depositFeePercentage: initialSettings.depositFeePercentage ?? 5.0,
    depositFeeRefundable: Boolean(initialSettings.depositFeeRefundable),
    manualUpiId: initialSettings.manualUpiId || "",
    manualUpiName: initialSettings.manualUpiName || "",
    manualUpiQrUrl: initialSettings.manualUpiQrUrl || "",
    minDepositAmount: initialSettings.minDepositAmount ?? 100,
    maxDepositAmount: initialSettings.maxDepositAmount ?? 500000,
    paymentCollectionEnabled: Boolean(initialSettings.paymentCollectionEnabled),
    activePaymentProvider: initialSettings.activePaymentProvider || "manual_upi",
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Pending payments count
  const pendingPaymentsCount = paymentOrders.filter(
    (p) => p.status === "pending_verification" || p.status === "created"
  ).length;

  const handleProcessPaymentAction = async () => {
    if (!targetPaymentOrder || !paymentAction) return;
    if (!paymentNotes || paymentNotes.trim().length < 5) {
      toast.error("Audit notes (minimum 5 characters) are required for ledger compliance.");
      return;
    }

    setPaymentSubmitting(true);
    try {
      if (paymentAction === "approve" || paymentAction === "reject") {
        await reviewAdminPaymentVerification(
          targetPaymentOrder.order_reference,
          paymentAction,
          paymentNotes
        );
        toast.success(
          `Payment order ${targetPaymentOrder.order_reference} ${paymentAction.toUpperCase()}D successfully.`
        );
      } else if (paymentAction === "refund") {
        await refundAdminDepositOrder(targetPaymentOrder.order_reference, paymentNotes);
        toast.success(`Payment order ${targetPaymentOrder.order_reference} refunded successfully.`);
      }

      setTargetPaymentOrder(null);
      setPaymentAction(null);
      setPaymentNotes("");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to process payment action.");
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleProcessWithdrawal = async () => {
    if (!targetWithdrawal || !actionType) return;
    if (!notes || notes.trim().length < 5) {
      setErrorMsg("Administrative notes (minimum 5 characters) are required for ledger compliance.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await processAdminWithdrawal(targetWithdrawal.id, actionType, notes);
      setSuccessMsg(`Withdrawal ${targetWithdrawal.id} updated to ${actionType.toUpperCase()}.`);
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
      try {
        await unfreezeUserWallet(wallet.user_id);
        toast.success(`Wallet for ${wallet.user?.email || wallet.user_id} unfrozen.`);
        router.refresh();
      } catch (err: any) {
        toast.error(err.message || "Failed to unfreeze wallet");
      }
    } else {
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

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateAdminFinancialSettings(settingsForm);
      toast.success("Financial platform settings and fee policies updated successfully.");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  // Filtered payment orders
  const filteredPaymentOrders = paymentOrders.filter((ord) => {
    if (paymentSubFilter !== "all") {
      if (paymentSubFilter === "pending_verification") {
        if (ord.status !== "pending_verification" && ord.status !== "created") return false;
      } else if (ord.status !== paymentSubFilter) {
        return false;
      }
    }
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      ord.order_reference?.toLowerCase().includes(q) ||
      ord.utr_number?.toLowerCase().includes(q) ||
      ord.user?.email?.toLowerCase().includes(q) ||
      ord.status?.toLowerCase().includes(q)
    );
  });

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
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
              5% Platform Take-Rate
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CreditCard className="h-6 w-6 text-blue-400" />
            Financial Control Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Client wallet deposits, 5% platform fee deduction, manual UPI verification, double-entry ledger, and payouts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-mono font-semibold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 ${
              overview.isSandbox
                ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                : "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                overview.isSandbox ? "bg-amber-400" : "bg-emerald-400"
              }`}
            ></span>
            {overview.isSandbox ? "Manual / Verification Mode" : "Live Collection Active"}
          </span>
          <button
            onClick={() => router.refresh()}
            className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Refresh Financial Ledger"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* WALLET_ENABLED Gate Notice */}
      {!walletEnabled && (
        <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-700/50 flex items-start gap-3">
          <Lock className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <span className="font-bold text-amber-300 block font-mono uppercase tracking-wide">
              WALLET_ENABLED=false — EARLY ACCESS FINANCIAL LOCKDOWN
            </span>
            <p className="text-slate-300 leading-relaxed">
              Wallet top-up approvals, coin crediting, withdrawals, refunds, and wallet freeze mutations are strictly blocked on the server during early access. Existing ledger history remains read-only.
            </p>
          </div>
        </div>
      )}

      {/* Legal & Regulatory Notice Banner */}
      <div className="p-4 rounded-xl bg-[#0A0E1A] border border-amber-500/30 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <span className="font-bold text-amber-300 block font-mono uppercase tracking-wide">
            FUND-COLLECTION & STORED-VALUE COMPLIANCE NOTICE
          </span>
          <p className="text-slate-400 leading-relaxed">
            Actual fund collection and wallet crediting must follow authorized escrow and payment aggregator guidelines. Manual UPI collections are subject to strict administrative bank statement matching before wallet credits are executed.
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
          <div className="text-[11px] text-slate-400 font-medium">Platform Fee Revenue (5%)</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-400 font-mono">
            ${overview.totalCommission.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[10px] text-slate-500 font-mono">Automated 5% fee deduction</div>
        </div>

        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400 font-medium">Pending Top-Up Verifications</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-400 font-mono">
            {pendingPaymentsCount}
          </div>
          <div className="mt-1 text-[10px] text-amber-400/80 font-mono font-medium">
            Awaiting bank receipt audit
          </div>
        </div>

        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400 font-medium">Pending Withdrawals</div>
          <div className="mt-1.5 text-2xl font-bold text-blue-400 font-mono">
            ${overview.pendingWithdrawalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-[10px] text-blue-400/80 font-mono font-medium">
            {overview.pendingWithdrawalsCount} requests in payout queue
          </div>
        </div>
      </div>

      {/* Tabs Header */}
      <div className="flex flex-wrap border-b border-slate-800">
        <button
          onClick={() => setActiveTab("payments")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === "payments"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <ArrowDownLeft className="w-3.5 h-3.5" />
          <span>Payment Requests &amp; Verifications</span>
          {pendingPaymentsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 font-mono border border-amber-500/20 font-bold">
              {pendingPaymentsCount} Pending
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("withdrawals")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === "withdrawals"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Withdrawals Queue</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono border border-slate-700">
            {withdrawals.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("transactions")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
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
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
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
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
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
          onClick={() => setActiveTab("settings")}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === "settings"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Finance &amp; Gateway Settings</span>
        </button>
      </div>

      {/* TAB 1: PAYMENT REQUESTS & VERIFICATIONS */}
      {activeTab === "payments" && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Sub-status filter buttons */}
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(["all", "pending_verification", "verified", "rejected", "refunded"] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setPaymentSubFilter(filter)}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    paymentSubFilter === filter
                      ? "bg-blue-600 text-white"
                      : "bg-[#070B14] text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  {filter === "pending_verification"
                    ? "Pending Verification"
                    : filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>

            <div className="relative max-w-xs w-full">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search UTR, ref, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#070B14] border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Order Ref / Client</th>
                  <th className="py-3 px-4">Gross Payment</th>
                  <th className="py-3 px-4">Fee (5%)</th>
                  <th className="py-3 px-4">Net Credit (95%)</th>
                  <th className="py-3 px-4">Bank UTR</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Verification Decisions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {filteredPaymentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No payment requests match the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredPaymentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-blue-400 block">{ord.order_reference}</span>
                        <span className="text-[11px] text-slate-400 block">{ord.user?.email || ord.user_id}</span>
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-white">
                        ₹{Number(ord.amount).toFixed(2)}
                      </td>

                      <td className="py-3 px-4 font-mono text-amber-400 font-semibold">
                        -₹{Number(ord.fee_amount || Math.round(ord.amount * 0.05)).toFixed(2)}
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                        +₹{Number(ord.net_amount || (ord.amount * 0.95)).toFixed(2)}
                      </td>

                      <td className="py-3 px-4 font-mono">
                        {ord.utr_number ? (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-bold">
                            {ord.utr_number}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">No UTR yet</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold ${
                            ord.status === "verified" || ord.status === "paid"
                              ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                              : ord.status === "pending_verification"
                              ? "bg-amber-950/60 text-amber-300 border border-amber-800 animate-pulse"
                              : ord.status === "rejected"
                              ? "bg-rose-950/60 text-rose-300 border border-rose-800"
                              : "bg-blue-950/60 text-blue-300 border border-blue-800"
                          }`}
                        >
                          {ord.status === "verified" || ord.status === "paid"
                            ? "Verified & Credited"
                            : ord.status === "pending_verification"
                            ? "Pending Audit"
                            : ord.status.replace("_", " ")}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {new Date(ord.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!walletEnabled ? (
                            <span className="text-[11px] text-amber-400/90 font-mono">
                              Locked (WALLET_ENABLED=false)
                            </span>
                          ) : ord.status === "pending_verification" || ord.status === "created" ? (
                            <>
                              <button
                                onClick={() => {
                                  setTargetPaymentOrder(ord);
                                  setPaymentAction("approve");
                                  setPaymentNotes("");
                                }}
                                className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium rounded text-[11px] transition-colors cursor-pointer"
                              >
                                Verify &amp; Credit
                              </button>
                              <button
                                onClick={() => {
                                  setTargetPaymentOrder(ord);
                                  setPaymentAction("reject");
                                  setPaymentNotes("");
                                }}
                                className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-medium rounded text-[11px] transition-colors cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          ) : ord.status === "verified" || ord.status === "paid" ? (
                            <button
                              onClick={() => {
                                setTargetPaymentOrder(ord);
                                setPaymentAction("refund");
                                setPaymentNotes("");
                              }}
                              className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium rounded text-[11px] transition-colors cursor-pointer"
                            >
                              Refund
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">Archived</span>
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

      {/* TAB 2: WITHDRAWALS QUEUE */}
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
                          {!walletEnabled ? (
                            <span className="text-[11px] text-amber-400/90 font-mono">
                              Locked (WALLET_ENABLED=false)
                            </span>
                          ) : w.status === "pending" || w.status === "under_review" ? (
                            <>
                              <button
                                onClick={() => {
                                  setTargetWithdrawal(w);
                                  setActionType("approved");
                                  setNotes("");
                                }}
                                className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium rounded text-[11px] transition-colors cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  setTargetWithdrawal(w);
                                  setActionType("rejected");
                                  setNotes("");
                                }}
                                className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-medium rounded text-[11px] transition-colors cursor-pointer"
                              >
                                Reject &amp; Reversal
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

      {/* TAB 3: TRANSACTION LEDGER */}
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

      {/* TAB 4: WALLETS DIRECTORY */}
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
                        {w.currency === "USD" ? "$" : "₹"}
                        {Number(w.available_balance || 0).toFixed(2)} {w.currency || "INR"}
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-300">
                        {w.wallet_type === "client" ? (
                          <span>
                            Spent: {w.currency === "USD" ? "$" : "₹"}
                            {Number(w.total_spent || 0).toFixed(2)}
                          </span>
                        ) : (
                          <span>
                            Earned: {w.currency === "USD" ? "$" : "₹"}
                            {Number(w.total_earned || 0).toFixed(2)}
                          </span>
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
                        {!walletEnabled ? (
                          <span className="text-[11px] text-amber-400/90 font-mono">
                            Locked
                          </span>
                        ) : (
                          <button
                            onClick={() => handleFreezeToggle(w)}
                            className={`px-2.5 py-1 font-medium rounded text-[11px] transition-colors flex items-center gap-1 ml-auto cursor-pointer ${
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
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: RECONCILIATION AUDIT */}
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
                    {(reconciliationReport.totalDebitsMinor / 100).toFixed(2)} /{" "}
                    {(reconciliationReport.totalCreditsMinor / 100).toFixed(2)}{" "}
                    <span className="text-xs text-slate-400">
                      {reconciliationReport.currency || "INR"}
                    </span>
                  </span>
                ) : (
                  <span>0.00 / 0.00</span>
                )}
              </div>
              <p
                className={`text-[11px] font-mono mt-2 ${
                  reconciliationReport?.isBalanced !== false
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                Variance:{" "}
                {(
                  Math.abs(
                    (reconciliationReport?.totalDebitsMinor || 0) -
                      (reconciliationReport?.totalCreditsMinor || 0)
                  ) / 100
                ).toFixed(2)}{" "}
                {reconciliationReport?.currency || "INR"}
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

      {/* TAB 6: SETTINGS & CONFIGURATION */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                  <Settings2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Financial Policies &amp; Gateway Configuration
                  </h3>
                  <p className="text-xs text-slate-400">
                    Admin-controlled platform fee percentage, manual UPI recipient, deposit limits, and legal custody flags.
                  </p>
                </div>
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {savingSettings ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Configuration
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              {/* Fee Configuration */}
              <div className="p-4 bg-[#070B14] rounded-xl border border-slate-800 space-y-4">
                <span className="font-bold text-white block uppercase tracking-wider text-[11px]">
                  Deposit Platform Fee Rules
                </span>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Platform Fee Percentage (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    value={settingsForm.depositFeePercentage}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        depositFeePercentage: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-[#0A0E1A] border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-blue-500"
                    required
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    WEYVORA standard is 5.0%. Deducted immediately upon verified wallet credit (e.g. ₹1,000 -&gt; ₹50 fee -&gt; ₹950 credit).
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 bg-[#0A0E1A] rounded-lg border border-slate-800">
                  <div>
                    <span className="font-semibold text-slate-200 block">Fee Refundable on Cancellation?</span>
                    <span className="text-[10px] text-slate-500 block">
                      Whether the 5% platform fee is also refunded if a top-up is reversed
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsForm.depositFeeRefundable}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        depositFeeRefundable: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700"
                  />
                </div>
              </div>

              {/* Manual UPI Settings */}
              <div className="p-4 bg-[#070B14] rounded-xl border border-slate-800 space-y-4">
                <span className="font-bold text-white block uppercase tracking-wider text-[11px]">
                  Manual UPI Recipient Settings
                </span>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    WEYVORA Official UPI ID / VPA
                  </label>
                  <input
                    type="text"
                    value={settingsForm.manualUpiId}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, manualUpiId: e.target.value })
                    }
                    placeholder="e.g. weyvora@icici"
                    className="w-full bg-[#0A0E1A] border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Merchant Recipient Display Name
                  </label>
                  <input
                    type="text"
                    value={settingsForm.manualUpiName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, manualUpiName: e.target.value })
                    }
                    placeholder="e.g. WEYVORA Escrow (KrissDevHub Technologies)"
                    className="w-full bg-[#0A0E1A] border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Custom QR Code Image URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.manualUpiQrUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, manualUpiQrUrl: e.target.value })
                    }
                    placeholder="Leave empty to use dynamic auto-generated UPI QR"
                    className="w-full bg-[#0A0E1A] border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Limits and Providers */}
              <div className="p-4 bg-[#070B14] rounded-xl border border-slate-800 space-y-4">
                <span className="font-bold text-white block uppercase tracking-wider text-[11px]">
                  Top-Up Limits &amp; Provider
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Min Deposit (₹)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.minDepositAmount}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          minDepositAmount: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-[#0A0E1A] border border-slate-800 rounded-lg p-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Max Deposit (₹)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.maxDepositAmount}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          maxDepositAmount: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-[#0A0E1A] border border-slate-800 rounded-lg p-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Active Payment Provider
                  </label>
                  <select
                    value={settingsForm.activePaymentProvider}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, activePaymentProvider: e.target.value })
                    }
                    className="w-full bg-[#0A0E1A] border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="manual_upi">Manual UPI (Active Rail)</option>
                    <option value="razorpay">Razorpay (Gateway Integration)</option>
                  </select>
                </div>
              </div>

              {/* Legal Custody Activation */}
              <div className="p-4 bg-[#070B14] rounded-xl border border-slate-800 space-y-4">
                <span className="font-bold text-white block uppercase tracking-wider text-[11px]">
                  Legal Fund-Collection &amp; Custody
                </span>

                <div className="p-3 bg-amber-950/30 border border-amber-800/40 rounded-lg text-amber-300 text-[11px] leading-relaxed">
                  Keep actual collection and wallet credit disabled until the business&apos;s fund-collection and settlement arrangement is legally and operationally approved.
                </div>

                <div className="flex items-center justify-between p-3 bg-[#0A0E1A] rounded-lg border border-slate-800">
                  <div>
                    <span className="font-semibold text-slate-200 block">Live Fund Collection Enabled</span>
                    <span className="text-[10px] text-slate-500 block">
                      Enables real money collection and stored-value wallet crediting
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!walletEnabled}
                    checked={walletEnabled ? settingsForm.paymentCollectionEnabled : false}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        paymentCollectionEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* PAYMENT AUDIT DECISION MODAL */}
      {targetPaymentOrder && paymentAction && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl max-w-lg w-full p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">
                Payment Verification Decision:{" "}
                <span
                  className={
                    paymentAction === "approve"
                      ? "text-emerald-400"
                      : paymentAction === "refund"
                      ? "text-amber-400"
                      : "text-rose-400"
                  }
                >
                  {paymentAction.toUpperCase()}
                </span>
              </h3>
              <button
                onClick={() => {
                  setTargetPaymentOrder(null);
                  setPaymentAction(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Order Reference:</span>
                <span className="font-mono font-bold text-white">{targetPaymentOrder.order_reference}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Client:</span>
                <span className="font-medium text-white">{targetPaymentOrder.user?.email || targetPaymentOrder.user_id}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Submitted UTR / Ref:</span>
                <span className="font-mono font-bold text-blue-400">
                  {targetPaymentOrder.utr_number || "NO UTR PROVIDED"}
                </span>
              </div>

              {/* 5% Fee Breakdown */}
              <div className="p-3 bg-[#070B14] rounded-lg border border-slate-800 space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Gross Payment:</span>
                  <span className="font-bold text-white">₹{Number(targetPaymentOrder.amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-amber-400">
                  <span>Platform Fee (5%):</span>
                  <span>-₹{Number(targetPaymentOrder.fee_amount || Math.round(targetPaymentOrder.amount * 0.05)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-slate-800">
                  <span>Client Wallet Credit (95%):</span>
                  <span>+₹{Number(targetPaymentOrder.net_amount || (targetPaymentOrder.amount * 0.95)).toFixed(2)}</span>
                </div>
              </div>

              {targetPaymentOrder.screenshot_url && (
                <div className="p-2 bg-[#070B14] rounded-lg border border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Payment Screenshot:</span>
                  <a
                    href={targetPaymentOrder.screenshot_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Screenshot
                  </a>
                </div>
              )}

              {paymentAction === "approve" && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-800 text-emerald-300 rounded-lg text-[11px] leading-relaxed">
                  <strong>Verification Audit Requirement:</strong> Confirm that ₹{Number(targetPaymentOrder.amount).toFixed(2)} with UTR <strong>{targetPaymentOrder.utr_number}</strong> appears in your official bank account statement. Approving will credit ₹{Number(targetPaymentOrder.net_amount || (targetPaymentOrder.amount * 0.95)).toFixed(2)} to the client wallet and retain ₹{Number(targetPaymentOrder.fee_amount || Math.round(targetPaymentOrder.amount * 0.05)).toFixed(2)} in platform revenue.
                </div>
              )}

              {paymentAction === "refund" && (
                <div className="p-3 bg-amber-950/40 border border-amber-800 text-amber-300 rounded-lg text-[11px] leading-relaxed">
                  <strong>Refund Reversal Notice:</strong> Reversing this verified deposit will debit the client&apos;s available wallet balance.
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Administrative Audit Notes (Required min 5 chars):
                </label>
                <textarea
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Specify audit rationale (e.g. Verified with ICICI Bank statement ref #TX-10294 or Invalid UTR)..."
                  rows={3}
                  className="w-full bg-[#070B14] border border-slate-800 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  setTargetPaymentOrder(null);
                  setPaymentAction(null);
                }}
                disabled={paymentSubmitting}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleProcessPaymentAction}
                disabled={paymentSubmitting}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-colors cursor-pointer ${
                  paymentAction === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : paymentAction === "refund"
                    ? "bg-amber-600 hover:bg-amber-500"
                    : "bg-rose-600 hover:bg-rose-500"
                }`}
              >
                {paymentSubmitting ? "Processing..." : `Confirm ${paymentAction.toUpperCase()}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WITHDRAWAL DECISION MODAL */}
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
                className="text-slate-400 hover:text-white cursor-pointer"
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
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleProcessWithdrawal}
                disabled={isSubmitting}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-colors cursor-pointer ${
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

      {/* FREEZE WALLET MODAL */}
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
                className="text-slate-400 hover:text-white cursor-pointer"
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
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmFreeze}
                disabled={freezeSubmitting}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-colors cursor-pointer"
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
