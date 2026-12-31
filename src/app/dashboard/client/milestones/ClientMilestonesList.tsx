"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ListTodo,
  Search,
  Filter,
  DollarSign,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Wallet,
  Lock,
} from "lucide-react";
import {
  approveMilestone,
  requestMilestoneRevision,
} from "@/app/actions/client";
import { fundMilestoneFromWallet } from "@/app/actions/payments";
import { useCurrency } from "@/components/providers/CurrencyProvider";

export interface ClientMilestoneItem {
  id: string;
  contract_id: string;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  due_date?: string;
  status: "pending" | "funded" | "in_progress" | "submitted" | "revision_requested" | "approved";
  is_funded?: boolean;
  deliverables?: string;
  submission_notes?: string;
  submitted_at?: string;
  approved_at?: string;
  revision_count?: number;
  contract?: {
    id: string;
    title: string;
    project_id: string;
    freelancer?: {
      id: string;
      user_id: string;
      full_name: string;
      avatar_url?: string;
      professional_headline?: string;
    };
  };
}

interface ClientMilestonesListProps {
  initialMilestones: ClientMilestoneItem[];
  selectedContractId?: string;
  walletBalance?: number;
  walletCurrency?: string;
}

export default function ClientMilestonesList({
  initialMilestones,
  selectedContractId,
  walletBalance = 0,
  walletCurrency = "INR",
  walletEnabled = false,
}: ClientMilestonesListProps & { walletEnabled?: boolean }) {
  const router = useRouter();
  const { formatCurrency } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Revision Modal State
  const [activeRevisionMilestone, setActiveRevisionMilestone] =
    useState<ClientMilestoneItem | null>(null);
  const [revisionNotes, setRevisionNotes] = useState("");
  const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);

  // Approval & Wallet Funding Loading State
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [fundingId, setFundingId] = useState<string | null>(null);
  const [needsDepositPrompt, setNeedsDepositPrompt] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const actionLockRef = React.useRef(false);

  const handleFundFromWallet = async (milestoneId: string) => {
    setFundingId(milestoneId);
    setErrorMsg("");
    setSuccessMsg("");
    setNeedsDepositPrompt(false);
    try {
      const res = await fundMilestoneFromWallet(milestoneId);
      if (res?.error) {
        setErrorMsg(res.error);
        if (res.needsDeposit) {
          setNeedsDepositPrompt(true);
        }
        return;
      }
      setSuccessMsg(`Milestone funded from Client Wallet (${res.referenceId}).`);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to fund milestone.");
    } finally {
      setFundingId(null);
    }
  };

  const filteredMilestones = initialMilestones.filter((m) => {
    if (selectedContractId && m.contract_id !== selectedContractId) {
      return false;
    }

    const matchesSearch =
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.contract?.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.contract?.freelancer?.full_name
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" || m.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleApprove = async (milestoneId: string) => {
    if (actionLockRef.current || approvingId) return;
    const confirmText = walletEnabled
      ? "Are you sure you want to approve this milestone? Escrow funds will be released to the freelancer."
      : "Confirm marking this deliverable as approved?\n\nDuring early access, payment is made directly to the freelancer outside WEYVORA.";
    if (!confirm(confirmText)) {
      return;
    }

    actionLockRef.current = true;
    setApprovingId(milestoneId);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await approveMilestone(milestoneId);
      setSuccessMsg(
        walletEnabled
          ? "Milestone approved and payment released to freelancer."
          : "Work approved, payment handled outside WEYVORA."
      );
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Approval failed.");
    } finally {
      actionLockRef.current = false;
      setApprovingId(null);
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionLockRef.current || isSubmittingRevision) return;
    if (!activeRevisionMilestone || !revisionNotes.trim()) {
      setErrorMsg("Please enter revision notes.");
      return;
    }

    actionLockRef.current = true;
    setIsSubmittingRevision(true);
    setErrorMsg("");
    try {
      await requestMilestoneRevision(
        activeRevisionMilestone.id,
        revisionNotes.trim()
      );
      setSuccessMsg("Revision requested from freelancer.");
      setActiveRevisionMilestone(null);
      setRevisionNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to submit revision.");
    } finally {
      actionLockRef.current = false;
      setIsSubmittingRevision(false);
    }
  };

  // Metrics
  const submittedCount = initialMilestones.filter(
    (m) => m.status === "submitted"
  ).length;
  const inProgressCount = initialMilestones.filter(
    (m) => m.status === "in_progress"
  ).length;
  const approvedCount = initialMilestones.filter(
    (m) => m.status === "approved"
  ).length;
  const totalApprovedValue = initialMilestones
    .filter((m) => m.status === "approved")
    .reduce((acc, m) => acc + Number(m.amount || 0), 0);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            {walletEnabled ? "Approved & Released" : "Work Approved"}
          </span>
        );
      case "submitted":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            Awaiting Your Review
          </span>
        );
      case "revision_requested":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Revision Requested
          </span>
        );
      case "funded":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Escrow Funded
          </span>
        );
      case "in_progress":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
            In Progress
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-700">
            Pending
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          {needsDepositPrompt && (
            <Link
              href="/dashboard/client/billing"
              className="px-3 py-1.5 bg-[#1B3A6B] text-white rounded-lg text-xs font-semibold hover:bg-[#152e55] transition-colors"
            >
              Add Funds to Wallet →
            </Link>
          )}
        </div>
      )}

      {/* Wallet Balance Bar */}
      {walletEnabled ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Wallet className="w-4 h-4 text-[#1B3A6B]" />
            <span>
              Client Wallet Available Balance:{" "}
              <strong className="font-mono text-slate-900">
                {walletCurrency} {walletBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </span>
          </div>
          <Link
            href="/dashboard/client/billing"
            className="font-semibold text-[#1B3A6B] hover:underline"
          >
            Manage Wallet &amp; Add Funds →
          </Link>
        </div>
      ) : (
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-950">
          <span>
            <strong>Early Access:</strong> Free to use. Approving work marks the milestone complete, and payment is made directly to the freelancer outside WEYVORA.
          </span>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total Milestones
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-gray-900">
              {initialMilestones.length}
            </span>
            <ListTodo className="w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Awaiting Your Review
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-blue-600">
              {submittedCount}
            </span>
            {submittedCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 animate-bounce">
                Action Required
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            In Active Progress
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-gray-900">
              {inProgressCount}
            </span>
            <Clock className="w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Approved Milestone Value
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-emerald-600">
              {formatCurrency(totalApprovedValue, { fromCurrency: "USD" })}
            </span>
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by deliverable, contract, freelancer..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <span className="text-xs font-medium text-gray-500 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {[
            { key: "all", label: "All", count: initialMilestones.length },
            { key: "submitted", label: "Needs Review", count: submittedCount },
            { key: "in_progress", label: "In Progress", count: inProgressCount },
            { key: "approved", label: "Approved", count: approvedCount },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.key
                  ? "bg-[#1B3A6B] text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {/* Milestones List */}
      {filteredMilestones.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto mb-4">
            <ListTodo className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No milestones found
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            {searchQuery || statusFilter !== "all"
              ? "No milestones match your current filter. Try resetting search criteria."
              : "Milestones appear once you accept a freelancer proposal. You will be able to review deliverables and mark work approved here."}
          </p>
          <Link
            href="/dashboard/client/contracts"
            className="px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-sm font-medium hover:bg-[#152e55] transition-colors"
          >
            Go to Contracts
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMilestones.map((m) => {
            const isApproved = m.status === "approved";
            const isSubmitted = m.status === "submitted";
            const isFunded = Boolean(m.is_funded || m.status === "funded");

            return (
              <div
                key={m.id}
                className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:border-gray-300 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {getStatusBadge(m.status)}
                      {walletEnabled && isFunded && !isApproved && m.status !== "funded" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Escrow Funded
                        </span>
                      )}
                      {walletEnabled && !isFunded && !isApproved && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          <Lock className="w-3 h-3" /> Unfunded
                        </span>
                      )}
                      {!walletEnabled && isApproved && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Work approved, payment handled outside WEYVORA
                        </span>
                      )}
                      {m.due_date && (
                        <span className="text-xs text-gray-400 flex items-center gap-1 font-medium">
                          <Calendar className="w-3.5 h-3.5" />
                          Due: {m.due_date}
                        </span>
                      )}
                      {(m.revision_count || 0) > 0 && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                          {m.revision_count} Revision
                          {m.revision_count === 1 ? "" : "s"} Requested
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-gray-900">
                      {m.title}
                    </h3>

                    {m.contract && (
                      <p className="text-xs text-gray-500">
                        Contract:{" "}
                        <Link
                          href={`/dashboard/client/contracts/${m.contract.id}`}
                          className="text-[#1B3A6B] font-semibold hover:underline inline-flex items-center gap-0.5"
                        >
                          {m.contract.title}
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="text-2xl font-black text-gray-900">
                      {formatCurrency(m.amount, {
                        fromCurrency: m.currency || "USD",
                        showOriginal: true,
                      })}
                    </p>
                  </div>
                </div>

                {m.description && (
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {m.description}
                  </p>
                )}

                {/* Freelancer Submission Box */}
                {(m.submission_notes || m.deliverables) && (
                  <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-xl space-y-2 text-xs">
                    <p className="font-bold text-blue-900">
                      Freelancer Deliverable Submission
                    </p>
                    {m.submission_notes && (
                      <p className="text-blue-800 leading-relaxed">
                        {m.submission_notes}
                      </p>
                    )}
                    {m.deliverables && (
                      <p className="font-mono text-blue-900 bg-white/70 p-2 rounded border border-blue-200 inline-block">
                        Deliverable: {m.deliverables}
                      </p>
                    )}
                  </div>
                )}

                {/* Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-3">
                    {m.contract?.freelancer && (
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center text-xs font-bold text-[#1B3A6B]">
                          {m.contract.freelancer.avatar_url ? (
                            <img
                              src={m.contract.freelancer.avatar_url}
                              alt={m.contract.freelancer.full_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            m.contract.freelancer.full_name.charAt(0)
                          )}
                        </div>
                        <span className="text-xs font-medium text-gray-700">
                          {m.contract.freelancer.full_name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!isApproved && (
                      <>
                        {walletEnabled && !isFunded && (
                          <button
                            onClick={() => handleFundFromWallet(m.id)}
                            disabled={fundingId === m.id}
                            className="px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-xs font-semibold hover:bg-[#152e55] transition-colors inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            {fundingId === m.id ? "Funding..." : "Fund from Wallet"}
                          </button>
                        )}

                        <button
                          onClick={() => handleApprove(m.id)}
                          disabled={(walletEnabled && !isFunded) || approvingId === m.id}
                          title={walletEnabled && !isFunded ? "Fund milestone from Client Wallet first" : undefined}
                          className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {approvingId === m.id
                            ? walletEnabled ? "Releasing..." : "Approving..."
                            : walletEnabled ? "Approve & Release Payment" : "Mark work approved"}
                        </button>

                        <button
                          onClick={() => {
                            setActiveRevisionMilestone(m);
                            setRevisionNotes("");
                          }}
                          className="px-3.5 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          Request Revision
                        </button>
                      </>
                    )}

                    <Link
                      href={`/dashboard/client/contracts/${m.contract_id}`}
                      className="px-3.5 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1"
                    >
                      View Contract
                      <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Revision Request Modal */}
      {activeRevisionMilestone && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Request Milestone Revision
              </h3>
              <button
                onClick={() => setActiveRevisionMilestone(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">
                Milestone
              </p>
              <p className="text-sm font-bold text-gray-900">
                {activeRevisionMilestone.title} (
                {formatCurrency(activeRevisionMilestone.amount)})
              </p>
            </div>

            <form onSubmit={handleRevisionSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Revision Request Details
                </label>
                <textarea
                  rows={4}
                  required
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  placeholder="Specify what modifications or fixes are necessary before approval..."
                  className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveRevisionMilestone(null)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRevision || !revisionNotes.trim()}
                  className="px-5 py-2 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700 transition-colors disabled:opacity-50"
                >
                  {isSubmittingRevision ? "Sending..." : "Submit Revision Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

