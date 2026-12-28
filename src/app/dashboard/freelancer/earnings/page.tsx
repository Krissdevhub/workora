"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  TrendingUp,
  Percent,
  Lock,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
  FileText,
  X,
  CheckCircle2,
  Building2,
  Inbox,
  Loader2,
  PlusCircle,
  CreditCard,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import {
  getFreelancerEarningsData,
  requestFreelancerWithdrawal,
} from "@/app/actions/payments";
import { MIN_WITHDRAWAL_THRESHOLD } from "@/lib/payments";
import { BankAccountModal } from "./BankAccountModal";
import { getCurrencySymbol } from "@/lib/currency";

export default function FreelancerEarningsPage() {
  const [loading, setLoading] = React.useState(true);
  const [withdrawModalOpen, setWithdrawModalOpen] = React.useState(false);
  const [bankModalOpen, setBankModalOpen] = React.useState(false);
  const [withdrawAmount, setWithdrawAmount] = React.useState("");
  const [payoutMethod, setPayoutMethod] = React.useState("bank_wire");
  const [selectedBankId, setSelectedBankId] = React.useState("");
  const [accountNumber, setAccountNumber] = React.useState("");
  const [processing, setProcessing] = React.useState(false);

  const [availableBalance, setAvailableBalance] = React.useState(0);
  const [pendingBalance, setPendingBalance] = React.useState(0);
  const [totalEarned, setTotalEarned] = React.useState(0);
  const [currency, setCurrency] = React.useState("INR");
  const [isFrozen, setIsFrozen] = React.useState(false);
  const [walletEnabled, setWalletEnabled] = React.useState(false);
  const [transactions, setTransactions] = React.useState<any[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = React.useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = React.useState<any[]>([]);

  const loadData = React.useCallback(async () => {
    try {
      const res = await getFreelancerEarningsData();
      if (res.data) {
        setWalletEnabled(Boolean((res.data as any).walletEnabled));
        setAvailableBalance(res.data.availableBalance || 0);
        setPendingBalance(res.data.pendingBalance || 0);
        setTotalEarned(res.data.totalEarned || 0);
        setCurrency(res.data.currency || "INR");
        setIsFrozen(Boolean(res.data.isFrozen));
        setTransactions(res.data.transactions || []);
        setWithdrawalRequests(res.data.withdrawalRequests || []);
        setBankAccounts(res.data.bankAccounts || []);

        if (res.data.bankAccounts && res.data.bankAccounts.length > 0) {
          const defaultAcc: any = res.data.bankAccounts.find((b: any) => b.isDefault || b.is_default) || res.data.bankAccounts[0];
          setSelectedBankId(defaultAcc.id);
          setAccountNumber(defaultAcc.accountNumberLast4 || defaultAcc.account_number_last4 || "");
        }

        if (res.data.availableBalance > 0) {
          setWithdrawAmount(res.data.availableBalance.toFixed(2));
        }
      }
    } catch (err) {
      console.error("Failed to load earnings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const currencySym = getCurrencySymbol(currency);
  const minThreshold = currency === "INR" ? 500 : (MIN_WITHDRAWAL_THRESHOLD || 20);

  // Compute calculated metrics
  const isWithdrawable = availableBalance >= minThreshold && !isFrozen;
  const grossSettlements = totalEarned > 0 ? totalEarned / 0.95 : 0;
  const platformFeesPaid = totalEarned > 0 ? grossSettlements - totalEarned : 0;
  const savingsVsOtherPlatforms = grossSettlements * 0.15; // 20% - 5% = 15% savings

  function handleOpenWithdrawModal() {
    if (!isWithdrawable) return;
    setWithdrawModalOpen(true);
  }

  async function handleWithdrawSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isWithdrawable) return;

    const amountNum = parseFloat(withdrawAmount);
    if (isNaN(amountNum) || amountNum < minThreshold) {
      toast.error(`Minimum withdrawal amount is ${currencySym}${minThreshold}.00 ${currency}.`);
      return;
    }
    if (amountNum > availableBalance) {
      toast.error(
        `Amount exceeds net available balance of ${currencySym}${availableBalance.toFixed(2)}`
      );
      return;
    }

    let finalAccNum = accountNumber;
    if (selectedBankId) {
      const bAcc: any = bankAccounts.find((b) => b.id === selectedBankId);
      if (bAcc) {
        const bName = bAcc.bankName || bAcc.bank_name || "Bank";
        const bLast4 = bAcc.accountNumberLast4 || bAcc.account_number_last4 || "0000";
        finalAccNum = `${bName} (••••${bLast4})`;
      }
    }

    if (!finalAccNum) {
      toast.error("Please enter or select a destination payout bank account.");
      return;
    }

    setProcessing(true);
    try {
      const res = await requestFreelancerWithdrawal(
        amountNum,
        payoutMethod,
        finalAccNum,
        selectedBankId || undefined
      );
      if (res.error) {
        toast.error(res.error);
        setProcessing(false);
        return;
      }

      setAvailableBalance(res.newBalance || 0);
      setWithdrawModalOpen(false);
      toast.success(
        `Withdrawal request ${res.refId} submitted! Funds queued for disbursal.`
      );
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to process withdrawal.");
    } finally {
      setProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="py-24 text-center space-y-3">
        <Loader2 className="h-7 w-7 text-blue-700 animate-spin mx-auto" />
        <p className="text-xs text-gray-500">Loading verified ledger balances...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Bank Account Linking Modal */}
      <BankAccountModal
        isOpen={bankModalOpen}
        onClose={() => setBankModalOpen(false)}
        onSuccess={loadData}
      />

      {/* Withdraw Modal */}
      {withdrawModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-900" />
                <h3 className="font-bold text-sm text-gray-900">
                  Withdraw Funds to Bank Account
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-gray-700">
                    Withdrawal Amount ({currency})
                  </label>
                  <span className="text-[11px] text-gray-500 font-medium">
                    Min: {currencySym}{minThreshold}.00 • Max: {currencySym}{availableBalance.toFixed(2)}
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-gray-500 font-bold">
                    {currencySym}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min={minThreshold}
                    max={availableBalance}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 pl-7 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-mono font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Payout Method
                </label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                >
                  <option value="bank_wire">
                    Direct Bank Transfer / NEFT / RTGS / IMPS
                  </option>
                  <option value="upi">Instant UPI Payout</option>
                  <option value="crypto">USDC / USDT Stablecoin Direct</option>
                </select>
              </div>

              {bankAccounts.length > 0 ? (
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-gray-700">
                      Destination Bank Account
                    </label>
                    <button
                      type="button"
                      onClick={() => setBankModalOpen(true)}
                      className="text-[11px] text-blue-700 font-semibold hover:underline"
                    >
                      + Add New Bank
                    </button>
                  </div>
                  <select
                    value={selectedBankId}
                    onChange={(e) => {
                      setSelectedBankId(e.target.value);
                      const b: any = bankAccounts.find((x) => x.id === e.target.value);
                      if (b) setAccountNumber(b.accountNumberLast4 || b.account_number_last4 || "");
                    }}
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 font-medium"
                  >
                    {bankAccounts.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName || b.bank_name} (••••{b.accountNumberLast4 || b.account_number_last4}) — {b.accountHolderName || b.account_holder_name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-gray-700">
                      Account Number / IBAN / UPI ID
                    </label>
                    <button
                      type="button"
                      onClick={() => setBankModalOpen(true)}
                      className="text-[11px] text-blue-700 font-semibold hover:underline"
                    >
                      Link Bank Account
                    </button>
                  </div>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="e.g. 50100492817281 or yourname@okaxis"
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 font-mono focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    required
                  />
                </div>
              )}

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-100 text-[11px] text-blue-900 leading-relaxed">
                WEYVORA processes payouts daily at 00:00 UTC. Bank transfer arrival time is usually within 1–2 business days. Flat 5% platform take-rate with 0% extra wire fees.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWithdrawModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing || availableBalance <= 0}
                  className="px-4 py-2 text-xs font-semibold text-white bg-green-700 hover:bg-green-800 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Processing...
                    </>
                  ) : (
                    `Confirm Withdrawal (${currencySym}${parseFloat(
                      withdrawAmount || "0"
                    ).toFixed(2)})`
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs uppercase tracking-wider text-slate-500 font-mono font-medium">
              Freelancer Finance
            </span>
            {isFrozen && (
              <span className="px-2 py-0.5 rounded text-[10px] bg-rose-100 text-rose-800 border border-rose-300 font-bold flex items-center gap-1">
                <Lock className="w-3 h-3" /> Payouts Restricted
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1915]">
            Earnings &amp; Financial Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[#7A7670] mt-1">
            Immutable transaction history, milestone settlement accounting, and 5% platform commission records.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBankModalOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold text-[#1B3A6B] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 text-[#1B3A6B]" />
              Link Bank Account
            </button>

            <Link
              href="/dashboard/freelancer/earnings/invoices"
              className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-[#E5E3DC] rounded-lg hover:bg-gray-50 flex items-center gap-1.5 transition-colors"
            >
              <FileText className="h-3.5 w-3.5 text-[#1B3A6B]" /> Tax Invoices
            </Link>
            <Badge variant="blue" size="md">
              {currency} Ledger
            </Badge>
            {walletEnabled ? (
              <button
                type="button"
                onClick={handleOpenWithdrawModal}
                disabled={!isWithdrawable}
                title={
                  isFrozen
                    ? "Wallet is temporarily frozen. Contact support."
                    : !isWithdrawable
                    ? "No withdrawable balance available."
                    : "Withdraw funds to verified payout method"
                }
                data-testid="withdraw-funds-button"
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all select-none ${
                  isWithdrawable
                    ? "text-white shadow-xs hover:opacity-95 cursor-pointer bg-[#1A7A4A]"
                    : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed opacity-75"
                }`}
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                Withdraw Funds
              </button>
            ) : (
              <Badge variant="amber" size="md">
                Withdrawals &amp; Wallets Coming soon
              </Badge>
            )}
          </div>
          {walletEnabled && !isWithdrawable && (
            <p className="text-[11px] text-gray-500 font-medium flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span>
                {isFrozen
                  ? "Payouts frozen by admin audit."
                  : "No withdrawable balance available."}
              </span>
              <span className="text-gray-400 font-normal">
                {availableBalance > 0 && !isFrozen
                  ? `(Min. threshold ${currencySym}${minThreshold}.00)`
                  : ""}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Financial Balances Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-6 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Net Available Ledger Balance
          </span>
          <span
            className={`text-3xl font-black font-mono ${
              isWithdrawable ? "text-[#1A7A4A]" : "text-gray-900"
            }`}
          >
            {currencySym}{availableBalance.toFixed(2)}
          </span>
          <div className="text-[11px] mt-1">
            {isWithdrawable ? (
              <span className="text-[#1A7A4A] font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Eligible for immediate disbursement
              </span>
            ) : (
              <span className="text-gray-500 font-medium flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                {isFrozen ? "Wallet frozen" : "Below minimum withdrawal limit"}
              </span>
            )}
          </div>
        </div>

        <div className="card p-6 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Gross Contract Settlements
          </span>
          <span className="text-3xl font-black font-mono text-[#1A1915]">
            {currencySym}{grossSettlements.toFixed(2)}
          </span>
          <span className="text-[11px] text-[#7A7670] block mt-1">
            Approved client milestone value
          </span>
        </div>

        <div className="card p-6 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Total Platform Fees Paid (5%)
          </span>
          <span className="text-3xl font-black font-mono text-[#1B3A6B]">
            {currencySym}{platformFeesPaid.toFixed(2)}
          </span>
          <span className="text-[11px] text-[#7A7670] block mt-1 font-medium">
            {walletEnabled ? "Platform service fee ledger record" : "Historical ledger record (Escrow & payouts Coming soon)"}
          </span>
        </div>
      </div>

      {/* Linked Bank Accounts Card */}
      <div className="card bg-white border border-[#E5E3DC] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DC]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1B3A6B] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1A1915]">
                Verified Payout Bank Accounts
              </h3>
              <p className="text-xs text-[#7A7670]">
                {walletEnabled
                  ? "Beneficiary bank accounts linked to your WEYVORA profile for withdrawal processing"
                  : "Bank linking & withdrawals are Coming soon (disabled during early access)"}
              </p>
            </div>
          </div>
          {walletEnabled && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBankModalOpen(true)}
              className="text-xs font-semibold text-[#1B3A6B] border-blue-200 hover:bg-blue-50"
            >
              <PlusCircle className="w-3.5 h-3.5 mr-1" /> Link Another Account
            </Button>
          )}
        </div>

        {bankAccounts.length === 0 ? (
          <div className="py-6 text-center text-xs text-gray-500">
            No bank account linked yet. Link your bank account for faster automated withdrawal approvals.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {bankAccounts.map((b: any) => (
              <div
                key={b.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-slate-900">{b.bankName || b.bank_name}</span>
                    {(b.isDefault || b.is_default) && (
                      <span className="text-[9px] font-mono px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded font-bold">
                        Primary
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-slate-600">
                    Account: •••• {b.accountNumberLast4 || b.account_number_last4}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono">
                    IFSC: {b.ifscCode || b.ifsc_code} • {b.accountHolderName || b.account_holder_name}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payout History Table (if any withdrawal requests exist) */}
      {withdrawalRequests.length > 0 && (
        <div className="card bg-white border border-[#E5E3DC] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#E5E3DC] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1A1915]">
                Disbursement &amp; Withdrawal Queue
              </h2>
              <p className="text-xs text-[#7A7670]">
                Status of all submitted payout requests through banking rails
              </p>
            </div>
            <Badge variant="blue">Automated Disbursal</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="table-weyvora">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Payment Rail</th>
                  <th>Account</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {withdrawalRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="font-mono text-xs text-[#1B3A6B] font-semibold">
                      {req.id?.slice(0, 12)}...
                    </td>
                    <td className="text-xs text-[#7A7670]">
                      {new Date(req.created_at).toLocaleDateString()}
                    </td>
                    <td className="font-bold text-xs text-slate-900 font-mono">
                      {currencySym}{Number(req.amount).toFixed(2)} {req.currency}
                    </td>
                    <td className="text-xs uppercase font-mono text-slate-600">
                      {req.payment_method?.replace("_", " ") || "Bank Wire"}
                    </td>
                    <td className="text-xs font-mono text-slate-500">
                      {req.payout_address || "Verified Bank"}
                    </td>
                    <td>
                      <Badge
                        variant={
                          req.status === "completed" || req.status === "approved"
                            ? "green"
                            : req.status === "rejected"
                            ? "red"
                            : "amber"
                        }
                        size="sm"
                        className="capitalize"
                      >
                        {req.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Regulatory & Payment Provider Notice */}
      <div className="card p-5 bg-[#FEF9F0] border border-[#F5D99A] text-xs text-[#7A5A1A] space-y-2">
        <div className="flex items-center gap-2 font-bold text-sm text-[#7A5A1A]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Payment Provider Abstraction &amp; Regulatory Compliance</span>
        </div>
        <p className="leading-relaxed">
          Internal ledger balances represent verified platform accounting credits. Payout transfers execute through banking rails and licensed disbursement partners according to AML/KYC international standards.
        </p>
      </div>

      {/* Ledger History Table */}
      <div className="card bg-white border border-[#E5E3DC] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#E5E3DC] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1A1915]">
              Settlement Ledger Entries
            </h2>
            <p className="text-xs text-[#7A7670]">
              Double-entry audit log of all contract approvals and withdrawals
            </p>
          </div>
          <Badge variant="green">5% Standard Rate Applied</Badge>
        </div>

        {transactions.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
              <Inbox className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-[#1A1915]">
              No ledger transactions recorded yet
            </h3>
            <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
              Once clients approve and release funded milestones for your active contracts, your 95% net payout will automatically settle here.
            </p>
            <div className="pt-2">
              <Link href="/dashboard/freelancer/projects">
                <Button variant="primary" size="sm">
                  Find Projects &amp; Submit Proposals
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-weyvora">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((entry) => {
                  const dateStr = new Date(
                    entry.created_at || Date.now()
                  ).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });
                  const isCredit = entry.type === "freelancer_earning" || entry.type === "project_payment";

                  return (
                    <tr key={entry.id || entry.reference_id}>
                      <td className="font-mono text-xs text-[#1B3A6B] font-semibold">
                        {entry.reference_id || entry.id?.slice(0, 8)}
                      </td>
                      <td className="text-xs text-[#7A7670]">{dateStr}</td>
                      <td>
                        <div className="text-xs font-semibold text-[#1A1915]">
                          {entry.description || "Milestone Payment Settle"}
                        </div>
                      </td>
                      <td
                        className={`font-bold text-xs font-mono ${
                          isCredit ? "text-[#1A7A4A]" : "text-[#1A1915]"
                        }`}
                      >
                        {isCredit ? "+" : "-"}{currencySym}{Number(entry.amount || 0).toFixed(2)}{" "}
                        {entry.currency || currency}
                      </td>
                      <td>
                        <Badge variant="neutral" size="sm" className="capitalize">
                          {entry.type?.replace("_", " ")}
                        </Badge>
                      </td>
                      <td>
                        <Badge
                          variant={
                            entry.status === "completed" || entry.status === "settled"
                              ? "green"
                              : entry.status === "processing" || entry.status === "pending"
                              ? "blue"
                              : "neutral"
                          }
                          size="sm"
                          className="capitalize"
                        >
                          {entry.status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
