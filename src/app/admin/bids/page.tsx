import Link from "next/link";
import {
  Zap,
  TrendingUp,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { getAdminBidTransactions } from "@/app/actions/admin";

export const metadata = {
  title: "Bid Allowances & Ledger Audit | WEYVORA Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminBidsPage() {
  const { transactions = [] } = await getAdminBidTransactions();

  let totalGranted = 0;
  let totalDeducted = 0;
  let totalRefunded = 0;
  let totalUpgrades = 0;

  transactions.forEach((tx: any) => {
    const amt = Number(tx.amount || 0);
    if (tx.type === "bid_grant") totalGranted += amt;
    if (tx.type === "bid_deduction") totalDeducted += amt;
    if (tx.type === "bid_refund") totalRefunded += amt;
    if (tx.type === "membership_upgrade") totalUpgrades++;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <Zap className="h-6 w-6 text-blue-700" />
            Bid Allowances, Consumption &amp; Membership Ledger
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            System-wide accounting ledger for early access promotional grants, proposal deductions, withdrawal refunds, and membership upgrades.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/freelancer/bids"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Freelancer View
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-blue-700 block mb-1">
            Total Bids Granted
          </span>
          <span className="text-2xl font-bold text-[#1B3A6B]">
            {totalGranted}
          </span>
          <span className="text-[11px] text-blue-600 block mt-1">
            Initial 20 early access grants
          </span>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-red-700 block mb-1">
            Proposals Submitted (Consumed)
          </span>
          <span className="text-2xl font-bold text-red-700">
            {totalDeducted}
          </span>
          <span className="text-[11px] text-red-600 block mt-1">
            1 bid deducted per submission
          </span>
        </div>

        <div className="rounded-xl border border-green-200 bg-green-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-green-700 block mb-1">
            Withdrawal Refunds Restored
          </span>
          <span className="text-2xl font-bold text-green-700">
            {totalRefunded}
          </span>
          <span className="text-[11px] text-green-600 block mt-1">
            1 bid returned on pending withdrawal
          </span>
        </div>

        <div className="rounded-xl border border-purple-200 bg-purple-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-purple-700 block mb-1">
            Membership Upgrades
          </span>
          <span className="text-2xl font-bold text-purple-700">
            {totalUpgrades}
          </span>
          <span className="text-[11px] text-purple-600 block mt-1">
            Basic, Plus, Pro, Premier
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900">
              Platform Bid Transactions Ledger ({transactions.length} Events)
            </h2>
            <p className="text-xs text-gray-400">
              Audit-grade transaction records for all bid allowance operations
            </p>
          </div>
          <span className="badge badge-gray text-[10px]">Audit Registry</span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-400">
            No bid ledger events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-gray-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-5 font-semibold">Reference</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">User ID</th>
                  <th className="py-3 px-4 font-semibold">Description</th>
                  <th className="py-3 px-4 font-semibold text-center">Amount</th>
                  <th className="py-3 px-5 font-semibold text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-5 font-mono text-[11px] text-gray-500">
                      {tx.reference_id}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`badge text-[10px] font-bold ${
                          tx.type === "bid_grant"
                            ? "badge-green"
                            : tx.type === "bid_deduction"
                            ? "badge-red"
                            : tx.type === "bid_refund"
                            ? "badge-blue"
                            : "badge-purple"
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-mono text-[11px] text-gray-500">
                      {tx.from_user_id}
                    </td>

                    <td className="py-3 px-4 text-gray-700 max-w-sm truncate text-[11px]">
                      {tx.description}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={`font-bold text-[11px] px-2 py-0.5 rounded ${
                          tx.type === "bid_deduction"
                            ? "bg-red-50 text-red-700"
                            : "bg-green-50 text-green-700"
                        }`}
                      >
                        {tx.type === "bid_deduction" ? `-${tx.amount}` : `+${tx.amount}`}
                      </span>
                    </td>

                    <td className="py-3 px-5 text-right text-gray-400 text-[11px]">
                      {new Date(tx.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

