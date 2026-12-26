import { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import { getClientWalletData } from "@/app/actions/payments";
import { parseHiringMetadata } from "@/lib/client-utils";
import { formatCurrency, getCurrencySymbol } from "@/lib/currency";
import { ClientWalletCard } from "./ClientWalletCard";
import {
  CreditCard,
  DollarSign,
  ShieldCheck,
  Receipt,
  Clock,
  ArrowRight,
  AlertTriangle,
  FileCheck2,
  Building2,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Billing & Escrow | Workora Client Portal",
  description: "View financial summaries, active escrow deposits, payment transactions, and invoices.",
};

export const dynamic = "force-dynamic";

export default async function ClientBillingPage() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/login?redirectTo=/dashboard/client/billing");
  }

  const { clientProfile, user, adminClient } = clientData;
  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const preferredCurrency = hiringMeta.currency_preference || "USD";

  // 1. Fetch contracts to calculate genuinely funded active escrow
  const { data: contracts } = await adminClient
    .from("contracts")
    .select("id, total_amount, status, milestones(id, amount, status)")
    .eq("client_id", clientProfile.id);

  const activeContracts = (contracts || []).filter((c: any) => c.status === "active");
  const completedContracts = (contracts || []).filter(
    (c: any) => c.status === "completed"
  );

  // Query completed milestone_funding transactions for this client so submitted/revision milestones remain tracked as funded
  const { data: fundingTxs = [] } = await adminClient
    .from("transactions")
    .select("milestone_id")
    .eq("from_user_id", user.id)
    .eq("type", "milestone_funding")
    .eq("status", "completed");

  const fundedMilestoneIds = new Set<string>(
    (fundingTxs || []).map((t: any) => t.milestone_id).filter(Boolean)
  );

  let activeEscrowAmount = 0;
  (contracts || []).forEach((c: any) => {
    if (c.status === "active") {
      (c.milestones || []).forEach((m: any) => {
        const isFunded = m.status === "funded" || fundedMilestoneIds.has(m.id);
        if (isFunded && m.status !== "approved" && m.status !== "cancelled") {
          activeEscrowAmount += Number(m.amount || 0);
        }
      });
    }
  });

  // 2. Fetch recent transactions for this user
  const { data: recentTransactions } = await adminClient
    .from("transactions")
    .select(`
      id,
      reference_id,
      type,
      status,
      amount,
      currency,
      description,
      created_at,
      contract_id,
      contracts (
        title
      )
    `)
    .eq("from_user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(6);

  // 3. Fetch client wallet data
  const walletRes = await getClientWalletData();
  const wallet = walletRes.data || {
    availableBalance: 0,
    reservedBalance: activeEscrowAmount,
    totalDeposited: 0,
    totalSpent: Number(clientProfile.total_spent || 0),
    currency: preferredCurrency,
    isFrozen: false,
  };

  const totalSpent = Number(clientProfile.total_spent || 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <CreditCard className="w-4 h-4 text-[#1B3A6B]" />
          <span>Finance</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Billing & Escrow
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Overview of platform escrow holdings, transaction ledger, and payment protection.
        </p>
      </div>

      {/* Payment Provider Disabled Banner */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-700">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-1 flex-1">
          <h3 className="text-sm font-bold text-amber-900">
            Payment Processing Disabled (Sandbox Mode)
          </h3>
          <p className="text-xs text-amber-800 leading-relaxed">
            Direct card charging and live bank disbursements are safely disabled (<code className="font-mono bg-amber-100 px-1 py-0.5 rounded">PAYMENT_PROVIDER_ENABLED=false</code>) until production payment service provider credentials are tied to KrissDevHub Technologies. Internal ledger tracking and milestone releases operate seamlessly.
          </p>
        </div>
        <div className="sm:self-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            Provider Idle
          </span>
        </div>
      </div>

      {/* Client Double-Entry Wallet Card */}
      <ClientWalletCard
        availableBalance={wallet.availableBalance}
        reservedEscrow={wallet.reservedBalance || activeEscrowAmount}
        totalDeposited={wallet.totalDeposited}
        totalPlatformFees={(wallet as any).totalPlatformFees || 0}
        totalSpent={wallet.totalSpent || totalSpent}
        depositFeePercentage={(wallet as any).depositFeePercentage ?? 5.0}
        currency={wallet.currency || preferredCurrency}
        isFrozen={wallet.isFrozen}
      />

      {/* Top 4 Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total Lifetime Spend
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-gray-900">
              {formatCurrency(totalSpent, preferredCurrency, { fromCurrency: "USD" })}
            </span>
            <DollarSign className="w-5 h-5 text-gray-400" />
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Verified releases</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Active In Escrow
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-600">
              {formatCurrency(activeEscrowAmount, preferredCurrency, { fromCurrency: "USD" })}
            </span>
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">
            Protected by Workora Escrow
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Active Contracts
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-gray-900">
              {activeContracts.length}
            </span>
            <FileCheck2 className="w-5 h-5 text-gray-400" />
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Engagements ongoing</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Completed Projects
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-blue-600">
              {completedContracts.length}
            </span>
            <CheckCircle2 className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Full delivery verified</p>
        </div>
      </div>

      {/* 2-Column: Billing Profile & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Company Billing Profile */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1B3A6B] flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Billing Entity & Information
                </h3>
                <p className="text-xs text-gray-500">
                  Used for automated platform invoices and tax documentation
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/client/profile"
              className="text-xs text-[#1B3A6B] font-semibold hover:underline"
            >
              Edit Details
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">
                Legal Company Name
              </p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {clientProfile.company_name || clientProfile.full_name || "Client Organization"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">
                Billing Contact Email
              </p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {user.email}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">
                Registered Location
              </p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {hiringMeta.city ? `${hiringMeta.city}, ` : ""}
                {hiringMeta.state ? `${hiringMeta.state}, ` : ""}
                {clientProfile.country || "India"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">
                Default Currency
              </p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {preferredCurrency} ({getCurrencySymbol(preferredCurrency)})
              </p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-600 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-gray-500" />
              <span>Primary Payment Rail: <strong>Platform Wire / Escrow Holding</strong></span>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Verified
            </span>
          </div>
        </div>

        {/* Action Hub */}
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-[#1B3A6B] to-[#0D2447] rounded-2xl p-6 text-white shadow-sm space-y-4">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h4 className="text-base font-bold">Invoices & Receipts</h4>
              <p className="text-xs text-blue-100 mt-1 leading-relaxed">
                Download itemized PDF receipts and tax statements for approved milestone releases.
              </p>
            </div>
            <Link
              href="/dashboard/client/billing/invoices"
              className="w-full py-2.5 px-4 bg-white text-[#1B3A6B] rounded-xl text-xs font-bold hover:bg-blue-50 transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
            >
              View Invoices
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-2">
            <h4 className="text-sm font-bold text-gray-900">Full Transaction Ledger</h4>
            <p className="text-xs text-gray-500">
              Audit line-by-line debit and credit history for all your project engagements.
            </p>
            <Link
              href="/dashboard/client/billing/history"
              className="text-xs font-semibold text-[#1B3A6B] hover:underline inline-flex items-center gap-1 pt-1"
            >
              Inspect Ledger Entries
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Transactions List */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Recent Transactions
            </h3>
            <p className="text-xs text-gray-500">
              Latest escrow releases, project deposits, and payments
            </p>
          </div>
          <Link
            href="/dashboard/client/billing/history"
            className="text-xs font-semibold text-[#1B3A6B] hover:underline inline-flex items-center gap-1"
          >
            View All
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {(!recentTransactions || recentTransactions.length === 0) ? (
          <div className="p-8 text-center text-gray-500 text-sm">
            No transactions recorded yet. When you approve milestones, payments will be logged here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase">
                  <th className="py-3 px-4">Reference ID</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentTransactions.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#1B3A6B]">
                      {tx.reference_id}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-gray-900 text-xs">
                        {tx.description}
                      </p>
                      {tx.contracts?.title && (
                        <p className="text-[11px] text-gray-400">
                          {tx.contracts.title}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 whitespace-nowrap">
                      {formatCurrency(tx.amount, preferredCurrency, {
                        fromCurrency: tx.currency || "USD",
                        showOriginal: true,
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top-Up Requests Queue */}
      {walletRes.data?.depositOrders && walletRes.data.depositOrders.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                Wallet Top-Up Requests &amp; Verification
              </h3>
              <p className="text-xs text-gray-500">
                Status of manual UPI submissions and payment orders
              </p>
            </div>
            <span className="text-xs font-mono font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">
              Manual UPI &amp; Gateways
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase">
                  <th className="py-3 px-4">Order Ref</th>
                  <th className="py-3 px-4">Deposit Amount</th>
                  <th className="py-3 px-4">Platform Fee (5%)</th>
                  <th className="py-3 px-4">Net Wallet Credit</th>
                  <th className="py-3 px-4">UTR Number</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {walletRes.data.depositOrders.map((ord: any) => (
                  <tr key={ord.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#1B3A6B]">
                      {ord.order_reference}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 font-mono">
                      ₹{Number(ord.amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-amber-600 font-semibold">
                      -₹{Number(ord.fee_amount || Math.round(ord.amount * 0.05)).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">
                      +₹{Number(ord.net_amount || (ord.amount * 0.95)).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {ord.utr_number || "Awaiting UTR"}
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap">
                      {new Date(ord.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        ord.status === "verified" || ord.status === "paid"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : ord.status === "pending_verification"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : ord.status === "rejected"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}>
                        {ord.status === "verified" || ord.status === "paid"
                          ? "Verified & Credited"
                          : ord.status === "pending_verification"
                          ? "Pending Audit"
                          : ord.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
