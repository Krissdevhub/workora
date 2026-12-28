"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sparkles,
  Zap,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Info,
  Calendar,
  Layers,
  FileText,
  CreditCard,
  History,
} from "lucide-react";
import {
  FreelancerBidSummary,
  upgradeMembershipPlan,
} from "@/app/actions/bids";
import { MEMBERSHIP_PLANS } from "@/lib/marketplace/bidsConfig";

interface Props {
  initialSummary: FreelancerBidSummary;
  walletEnabled?: boolean;
}

export default function FreelancerBidsClientView({ initialSummary, walletEnabled = false }: Props) {
  const [summary, setSummary] = React.useState<FreelancerBidSummary>(initialSummary);
  const [upgradingPlanId, setUpgradingPlanId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleUpgrade = async (planId: string) => {
    if (planId === summary.membershipPlan) return;
    setUpgradingPlanId(planId);
    setFeedback(null);

    const res = await upgradeMembershipPlan(planId);
    setUpgradingPlanId(null);

    if (res.error) {
      setFeedback({ type: "error", message: res.error });
    } else {
      setFeedback({
        type: "success",
        message: `Successfully updated membership tier to ${res.plan?.name}! Additional bids have been credited. (Billing integration: PENDING CONFIGURATION)`,
      });
      // Update local state optimistically
      const targetPlan = MEMBERSHIP_PLANS.find((p) => p.id === planId);
      if (targetPlan) {
        setSummary((prev) => ({
          ...prev,
          membershipPlan: targetPlan.id,
          planName: targetPlan.name,
          monthlyAllowance: targetPlan.monthlyAllowance,
          availableBids: prev.availableBids + (targetPlan.monthlyAllowance - prev.monthlyAllowance),
          history: [
            {
              id: `temp-${Date.now()}`,
              reference: `BID-UPGRADE-${Date.now().toString().slice(-6)}`,
              action: "Membership Plan Upgrade",
              amount: targetPlan.monthlyAllowance,
              description: `Upgraded tier to ${targetPlan.name} (${targetPlan.monthlyAllowance} monthly bids)`,
              date: new Date().toISOString(),
            },
            ...prev.history,
          ],
        }));
      }
    }
  };

  const formattedBonusExpiry = new Date(summary.bonusExpiresAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const formattedReplenish = new Date(summary.nextReplenishmentAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Membership &amp; Bids
            </h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3 text-blue-600" /> Early Access Launch Active
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Manage your bidding allowance, review deduction history, and upgrade your membership tier.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/freelancer/projects"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer"
            style={{ backgroundColor: "#1B3A6B" }}
          >
            <Zap className="h-3.5 w-3.5" /> Find Work to Bid
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs flex items-start gap-3 border ${
            feedback.type === "success"
              ? "bg-green-50 text-green-900 border-green-200"
              : "bg-red-50 text-red-900 border-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed">{feedback.message}</span>
        </div>
      )}

      {/* Early Access Launch Banner */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-indigo-50/40 to-white p-6 shadow-xs relative overflow-hidden">
        <div className="max-w-2xl relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="badge badge-blue text-[11px] font-bold">
              EARLY ACCESS LAUNCH BONUS
            </span>
            <span className="text-xs font-medium text-gray-500">
              Valid until {formattedBonusExpiry}
            </span>
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-1">
            20 Total Bids Granted for Early Platform Builders
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Every verified freelancer on WEYVORA starts with <strong>6 standard monthly bids</strong> plus a one-time bonus of <strong>14 promotional bids</strong> (20 total). Unused bonus bids remain valid for 90 days from profile verification. Standard bids refresh automatically on the 1st of each month.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-700">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" /> 1 Bid per Proposal
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" /> Restored if Withdrawn While Pending
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" /> Never Consumed on Failed Submission
            </div>
          </div>
        </div>
        <div className="hidden md:block absolute -right-6 -bottom-6 opacity-10">
          <Sparkles className="w-48 h-48 text-[#1B3A6B]" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Available Bids */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Available Bids
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#1B3A6B]">
              {summary.availableBids}
            </span>
            <span className="text-xs text-gray-400 font-medium">remaining</span>
          </div>
          <span className="text-[11px] text-green-700 font-semibold block mt-1">
            Ready to apply for jobs
          </span>
        </div>

        {/* Monthly Plan Allowance */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Monthly Base Allowance
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900">
              {summary.monthlyAllowance}
            </span>
            <span className="text-xs text-gray-400 font-medium">bids/mo</span>
          </div>
          <span className="text-[11px] text-gray-500 block mt-1">
            Refreshes on {formattedReplenish}
          </span>
        </div>

        {/* Promotional Launch Bonus */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Launch Bonus Credited
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-purple-700">
              +{summary.bonusBids}
            </span>
            <span className="text-xs text-purple-600 font-semibold text-[11px]">Free</span>
          </div>
          <span className="text-[11px] text-gray-500 block mt-1">
            Expires {formattedBonusExpiry}
          </span>
        </div>

        {/* Total Bids Consumed */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Proposals Submitted
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-700">
              {summary.usedBids}
            </span>
            <span className="text-xs text-gray-400 font-medium">bids used</span>
          </div>
          <span className="text-[11px] text-blue-700 block mt-1">
            <Link href="/dashboard/freelancer/proposals" className="hover:underline">
              View active proposals →
            </Link>
          </span>
        </div>
      </div>

      {/* Membership Tiers Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-gray-200">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Membership Tiers &amp; Capacity Plans
            </h2>
            <p className="text-xs text-gray-500">
              Select a tier based on your monthly project bidding volume.
            </p>
          </div>
          <span className="text-[11px] text-gray-400 italic">
            *External payments: PENDING CONFIGURATION
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {MEMBERSHIP_PLANS.map((plan) => {
            const isCurrent = summary.membershipPlan === plan.id;
            const isPending = upgradingPlanId === plan.id;

            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all bg-white ${
                  isCurrent
                    ? "border-[#1B3A6B] ring-2 ring-[#1B3A6B]/20 shadow-sm"
                    : "border-gray-200 hover:border-gray-300 shadow-xs"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <h3 className="font-bold text-gray-900 text-sm">
                      {plan.name}
                    </h3>
                    {plan.badge && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-[#1B3A6B]">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="mb-3">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-gray-900">
                        {plan.priceUsd === 0 ? "Free" : `$${plan.priceUsd}`}
                      </span>
                      {plan.priceUsd > 0 && (
                        <span className="text-xs text-gray-400">/mo</span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-blue-700">
                      {plan.monthlyAllowance} Bids per month
                    </span>
                  </div>

                  <p className="text-[11px] text-gray-500 mb-4 min-h-[32px] leading-relaxed">
                    {plan.description}
                  </p>

                  <ul className="space-y-2 mb-6 text-[11px] text-gray-600 border-t border-gray-100 pt-3">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  {isCurrent ? (
                    <button
                      disabled
                      className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-gray-100 text-gray-600 cursor-default"
                    >
                      Current Plan
                    </button>
                  ) : walletEnabled ? (
                    <button
                      onClick={() => handleUpgrade(plan.id)}
                      disabled={isPending}
                      className="w-full py-2 px-3 rounded-lg text-xs font-bold text-white bg-[#1B3A6B] hover:bg-[#152e55] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isPending ? "Upgrading..." : "Upgrade Plan"}
                    </button>
                  ) : (
                    <span className="w-full inline-flex items-center justify-center py-2 px-3 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Coming soon
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bid Transaction History Ledger */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <History className="h-4 w-4 text-gray-500" />
              Bid Ledger &amp; Usage History
            </h2>
            <p className="text-xs text-gray-400">
              Audit-grade ledger of every bid grant, consumption, and restoration event
            </p>
          </div>
          <span className="badge badge-gray text-[10px]">
            {summary.history.length} Ledger Events
          </span>
        </div>

        {summary.history.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-400">
            No bid ledger transactions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-gray-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-5 font-semibold">Reference</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                  <th className="py-3 px-4 font-semibold">Description</th>
                  <th className="py-3 px-4 font-semibold text-center">Bids</th>
                  <th className="py-3 px-5 font-semibold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {summary.history.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-5 font-mono text-[11px] text-gray-500">
                      {item.reference}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      {item.action}
                    </td>
                    <td className="py-3 px-4 text-gray-600 max-w-md truncate">
                      {item.description}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block font-bold px-2 py-0.5 rounded text-[11px] ${
                          item.amount > 0
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {item.amount > 0 ? `+${item.amount}` : item.amount}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right text-gray-400 text-[11px]">
                      {new Date(item.date).toLocaleDateString("en-US", {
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

      {/* Rules & Transparency Notice */}
      <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-150 flex items-start gap-3 text-xs text-blue-900">
        <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold block">WEYVORA Bidding &amp; Anti-Spam Policy</span>
          <p className="text-blue-800 leading-relaxed text-[11px]">
            Bids are consumed atomically only when a proposal is successfully submitted to an open client project. Demonstrative &ldquo;Early Access Sample&rdquo; projects do not consume bids and cannot receive live proposals. If you withdraw a proposal while its status is still pending review, your bid is restored to your balance immediately.
          </p>
        </div>
      </div>
    </div>
  );
}

