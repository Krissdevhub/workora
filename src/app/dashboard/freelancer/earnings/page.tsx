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
} from "lucide-react";
import { toast } from "sonner";
import {
  getFreelancerEarningsData,
  requestFreelancerWithdrawal,
} from "@/app/actions/payments";
import { MIN_WITHDRAWAL_THRESHOLD } from "@/lib/payments";

export default function FreelancerEarningsPage() {
  const [loading, setLoading] = React.useState(true);
  const [withdrawModalOpen, setWithdrawModalOpen] = React.useState(false);
  const [withdrawAmount, setWithdrawAmount] = React.useState("");
  const [payoutMethod, setPayoutMethod] = React.useState("bank_wire");
  const [accountNumber, setAccountNumber] = React.useState("");
  const [processing, setProcessing] = React.useState(false);

  const [availableBalance, setAvailableBalance] = React.useState(0);
  const [totalEarned, setTotalEarned] = React.useState(0);
  const [currency, setCurrency] = React.useState("USD");
  const [transactions, setTransactions] = React.useState<any[]>([]);

  React.useEffect(() => {
    async function loadData() {
      try {
        const res = await getFreelancerEarningsData();
        if (res.data) {
          setAvailableBalance(res.data.availableBalance || 0);
          setTotalEarned(res.data.totalEarned || 0);
          setCurrency(res.data.currency || "USD");
          setTransactions(res.data.transactions || []);
          if (res.data.availableBalance > 0) {
            setWithdrawAmount(res.data.availableBalance.toFixed(2));
          }
        }
      } catch (err) {
        console.error("Failed to load earnings:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute calculated metrics
  const isWithdrawable = availableBalance >= (MIN_WITHDRAWAL_THRESHOLD || 20);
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
    if (isNaN(amountNum) || amountNum < MIN_WITHDRAWAL_THRESHOLD) {
      toast.error(`Minimum withdrawal amount is $${MIN_WITHDRAWAL_THRESHOLD}.00 USD.`);
      return;
    }
    if (amountNum > availableBalance) {
      toast.error(
        `Amount exceeds net available balance of $${availableBalance.toFixed(2)}`
      );
      return;
    }

    setProcessing(true);
    try {
      const res = await requestFreelancerWithdrawal(
        amountNum,
        payoutMethod,
        accountNumber
      );
      if (res.error) {
        toast.error(res.error);
        setProcessing(false);
        return;
      }

      setAvailableBalance(res.newBalance || 0);
      setTransactions((prev) => [
        {
          id: res.refId,
          reference_id: res.refId,
          created_at: new Date().toISOString(),
          description: `Disbursement: ${
            payoutMethod === "bank_wire" ? "SWIFT/ACH Wire" : "Digital Payout"
          } to ...${accountNumber.slice(-4) || "8821"}`,
          amount: amountNum,
          currency: currency,
          type: "withdrawal",
          status: "processing",
        },
        ...prev,
      ]);
      setWithdrawModalOpen(false);
      toast.success(
        `Withdrawal request ${res.refId} submitted! Funds queued for disbursement.`
      );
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
                    Min: ${MIN_WITHDRAWAL_THRESHOLD}.00 • Max: ${availableBalance.toFixed(2)}
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-gray-500 font-bold">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min={MIN_WITHDRAWAL_THRESHOLD}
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
                    Direct Bank Wire / ACH (Global SWIFT)
                  </option>
                  <option value="stripe_connect">Stripe Express Payout</option>
                  <option value="crypto">USDC / USDT Stablecoin Direct</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Account Number / IBAN / Wallet Address
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="e.g. US4298102938102381 or 0x..."
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 font-mono focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                  required
                />
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-100 text-[11px] text-blue-900 leading-relaxed">
                Workora processes payouts daily at 00:00 UTC. Standard wire arrival
                time is 1–2 business days. Flat 5% platform take-rate with 0% extra
                wire fees.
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
                    `Confirm Withdrawal ($${parseFloat(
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
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1915]">
            Earnings &amp; Financial Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[#7A7670] mt-1">
            Immutable transaction history, milestone settlement accounting, and 5% platform commission records.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/freelancer/earnings/invoices"
              className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-[#E5E3DC] rounded-lg hover:bg-gray-50 flex items-center gap-1.5 transition-colors"
            >
              <FileText className="h-3.5 w-3.5 text-[#1B3A6B]" /> Tax Invoices
            </Link>
            <Badge variant="blue" size="md">
              Multi-Currency Ledger ({currency})
            </Badge>
            <button
              type="button"
              onClick={handleOpenWithdrawModal}
              disabled={!isWithdrawable}
              title={
                !isWithdrawable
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
          </div>
          {!isWithdrawable && (
            <p className="text-[11px] text-gray-500 font-medium flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span>No withdrawable balance available.</span>
              <span className="text-gray-400 font-normal">
                {availableBalance > 0
                  ? `(Min. threshold $${MIN_WITHDRAWAL_THRESHOLD}.00)`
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
            className={`text-3xl font-black ${
              isWithdrawable ? "text-[#1A7A4A]" : "text-gray-900"
            }`}
          >
            ${availableBalance.toFixed(2)}
          </span>
          <div className="text-[11px] mt-1">
            {isWithdrawable ? (
              <span className="text-[#1A7A4A] font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Eligible for immediate disbursement
              </span>
            ) : (
              <span className="text-gray-500 font-medium flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                No withdrawable balance available.
              </span>
            )}
          </div>
        </div>

        <div className="card p-6 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Gross Contract Settlements
          </span>
          <span className="text-3xl font-black text-[#1A1915]">
            ${grossSettlements.toFixed(2)}
          </span>
          <span className="text-[11px] text-[#7A7670] block mt-1">
            Approved client milestone value
          </span>
        </div>

        <div className="card p-6 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Total Platform Fees Paid (5%)
          </span>
          <span className="text-3xl font-black text-[#1B3A6B]">
            ${platformFeesPaid.toFixed(2)}
          </span>
          <span className="text-[11px] text-[#1A7A4A] block mt-1 font-semibold">
            {savingsVsOtherPlatforms > 0
              ? `Saved vs. 20% platforms: $${savingsVsOtherPlatforms.toFixed(2)}`
              : "Standard 5% Workora commission rate"}
          </span>
        </div>
      </div>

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
            <table className="table-workora">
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
                        className={`font-bold text-xs ${
                          isCredit ? "text-[#1A7A4A]" : "text-[#1A1915]"
                        }`}
                      >
                        {isCredit ? "+" : "-"}${Number(entry.amount || 0).toFixed(2)}{" "}
                        {entry.currency || "USD"}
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
