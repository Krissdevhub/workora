"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileCheck2,
  Calendar,
  DollarSign,
  User,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ArrowRight,
  Star,
  Download,
  AlertTriangle,
  Wallet,
  Lock,
} from "lucide-react";
import {
  approveMilestone,
  requestMilestoneRevision,
  submitFreelancerReview,
} from "@/app/actions/client";
import { fundMilestoneFromWallet } from "@/app/actions/payments";
import { useCurrency } from "@/components/providers/CurrencyProvider";

interface MilestoneItem {
  id: string;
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
}

interface ContractDetailViewProps {
  walletBalance?: number;
  walletCurrency?: string;
  walletEnabled?: boolean;
  contract: {
    id: string;
    project_id: string;
    proposal_id?: string;
    client_id: string;
    freelancer_id: string;
    title: string;
    description?: string;
    project_type: string;
    total_amount: number;
    currency: string;
    platform_commission_rate: number;
    platform_commission_amount: number;
    freelancer_amount: number;
    status: "pending" | "active" | "completed" | "cancelled" | "disputed";
    start_date?: string;
    end_date?: string;
    completed_at?: string;
    created_at: string;
    project?: {
      id: string;
      title: string;
      description?: string;
    };
    freelancer?: {
      id: string;
      user_id: string;
      full_name: string;
      avatar_url?: string;
      professional_headline?: string;
      country?: string;
      rating?: number;
      review_count?: number;
      profile_url_slug?: string;
    };
    milestones: MilestoneItem[];
    existingReview?: {
      id: string;
      rating: number;
      title: string;
      comment: string;
      created_at: string;
    } | null;
  };
}

export default function ContractDetailView({
  contract,
  walletBalance = 0,
  walletCurrency = "INR",
  walletEnabled = false,
}: ContractDetailViewProps) {
  const router = useRouter();
  const { formatCurrency } = useCurrency();

  // State for Revision Modal
  const [activeRevisionMilestone, setActiveRevisionMilestone] =
    useState<MilestoneItem | null>(null);
  const [revisionNotes, setRevisionNotes] = useState("");
  const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);

  // State for Review Modal
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Loading states
  const [approvingMilestoneId, setApprovingMilestoneId] = useState<string | null>(
    null
  );
  const [fundingMilestoneId, setFundingMilestoneId] = useState<string | null>(
    null
  );
  const [needsDepositPrompt, setNeedsDepositPrompt] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const actionLockRef = React.useRef(false);

  const handleFundMilestone = async (milestoneId: string) => {
    setFundingMilestoneId(milestoneId);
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
      setSuccessMsg(
        `Milestone funded into escrow from Client Wallet (${res.referenceId}).`
      );
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to fund milestone from wallet.");
    } finally {
      setFundingMilestoneId(null);
    }
  };

  const handleApproveMilestone = async (milestoneId: string) => {
    if (actionLockRef.current || approvingMilestoneId) return;
    const confirmText = walletEnabled
      ? "Are you sure you want to approve this milestone? This will release the funds from escrow to the freelancer."
      : "Confirm marking this deliverable as approved?\n\nDuring early access, payment is made directly to the freelancer outside WEYVORA.";
    if (!confirm(confirmText)) {
      return;
    }

    actionLockRef.current = true;
    setApprovingMilestoneId(milestoneId);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await approveMilestone(milestoneId);
      setSuccessMsg(
        walletEnabled
          ? "Milestone approved and payment successfully released!"
          : "Work approved, payment handled outside WEYVORA."
      );
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to approve milestone.");
    } finally {
      actionLockRef.current = false;
      setApprovingMilestoneId(null);
    }
  };

  const handleSendRevision = async (e: React.FormEvent) => {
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
      setSuccessMsg("Revision request sent to the freelancer.");
      setActiveRevisionMilestone(null);
      setRevisionNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to request revision.");
    } finally {
      actionLockRef.current = false;
      setIsSubmittingRevision(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionLockRef.current || isSubmittingReview) return;
    if (!reviewTitle.trim() || !reviewComment.trim()) {
      setErrorMsg("Please enter a review headline and comment.");
      return;
    }

    actionLockRef.current = true;
    setIsSubmittingReview(true);
    setErrorMsg("");
    try {
      await submitFreelancerReview({
        contractId: contract.id,
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      setSuccessMsg("Review submitted successfully! Thank you for your feedback.");
      setShowReviewModal(false);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to submit review.");
    } finally {
      actionLockRef.current = false;
      setIsSubmittingReview(false);
    }
  };

  const allMilestonesApproved =
    contract.milestones.length > 0 &&
    contract.milestones.every((m) => m.status === "approved");

  return (
    <div className="space-y-8">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/client/contracts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Contracts
        </Link>
        <span className="font-mono text-xs text-gray-400">
          Contract ID: {contract.id}
        </span>
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-gray-100">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                {contract.status}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium capitalize">
                {contract.project_type} Scope
              </span>
              <span className="text-xs text-gray-400">
                Started {contract.start_date || new Date(contract.created_at).toLocaleDateString()}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              {contract.title}
            </h1>
            {contract.project && (
              <p className="text-sm text-gray-500">
                Associated Project:{" "}
                <Link
                  href={`/dashboard/client/projects/${contract.project.id}`}
                  className="text-[#1B3A6B] font-semibold hover:underline inline-flex items-center gap-1"
                >
                  {contract.project.title}
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {contract.freelancer?.user_id && (
              <Link
                href="/dashboard/client/messages"
                className="px-4 py-2 border border-gray-200 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors inline-flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4 text-[#1B3A6B]" />
                Message Talent
              </Link>
            )}

            {!contract.existingReview && (allMilestonesApproved || contract.status === "completed") && (
              <button
                onClick={() => setShowReviewModal(true)}
                className="px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition-colors inline-flex items-center gap-2 shadow-sm"
              >
                <Star className="w-4 h-4 fill-white" />
                Leave Freelancer Review
              </button>
            )}
          </div>
        </div>

        {/* Financial Highlights */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Total Contract
            </p>
            <p className="text-xl sm:text-2xl font-black text-gray-900 mt-1">
              {formatCurrency(contract.total_amount, {
                fromCurrency: contract.currency || "USD",
                showOriginal: true,
              })}
            </p>
            <span className="text-[11px] text-gray-400">
              Contract value
            </span>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Platform Fee
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
              {walletEnabled
                ? formatCurrency(contract.platform_commission_amount || 0, {
                    fromCurrency: contract.currency || "USD",
                  })
                : "Free"}
            </p>
            <span className="text-[11px] text-gray-500 font-medium">
              {walletEnabled ? "WEYVORA platform fee" : "Early access — pay freelancer directly outside WEYVORA"}
            </span>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Freelancer Payout
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
              {formatCurrency(contract.freelancer_amount || 0, {
                fromCurrency: contract.currency || "USD",
              })}
            </p>
            <span className="text-[11px] text-gray-400">
              {walletEnabled ? "Net after fees" : "Handled outside WEYVORA"}
            </span>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 uppercase">
              Escrow Protection
            </p>
            <div className="flex items-center gap-1.5 mt-2 text-amber-700 font-semibold text-sm">
              <ShieldCheck className={`w-5 h-5 ${walletEnabled ? "text-emerald-600" : "text-amber-600"}`} />
              <span className={walletEnabled ? "text-emerald-700" : "text-amber-700"}>
                {walletEnabled ? "Full Guarantee" : "Coming soon"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Scope & Milestones */}
        <div className="lg:col-span-2 space-y-8">
          {/* Agreement Scope */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 mb-3">
              Contract Agreement & Scope
            </h3>
            <div className="prose prose-sm text-gray-600 max-w-none whitespace-pre-wrap leading-relaxed">
              {contract.description ||
                "Standard professional freelance engagement adhering to WEYVORA Master Services Agreement and project specification."}
            </div>
          </div>

          {/* Milestones & Deliverables */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Payment Milestones & Deliverables
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {walletEnabled
                    ? "Funds remain safely secured in escrow until you approve submitted work."
                    : "Escrow & payment protection are Coming soon — approving marks work complete (payment handled outside WEYVORA)."}
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-gray-100 text-gray-700">
                {contract.milestones.length} Milestone
                {contract.milestones.length === 1 ? "" : "s"}
              </span>
            </div>

            {contract.milestones.length === 0 ? (
              <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-xl">
                No individual milestones logged for this agreement.
              </div>
            ) : (
              <div className="space-y-4">
                {contract.milestones.map((milestone, idx) => {
                  const isSubmitted = milestone.status === "submitted";
                  const isApproved = milestone.status === "approved";
                  const isRevision = milestone.status === "revision_requested";
                  const isFunded = Boolean(milestone.is_funded || milestone.status === "funded");

                  return (
                    <div
                      key={milestone.id}
                      className="border border-gray-200 rounded-xl p-5 hover:border-gray-300 transition-all space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-full bg-[#1B3A6B] text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {idx + 1}
                          </span>
                          <div>
                            <h4 className="text-base font-semibold text-gray-900">
                              {milestone.title}
                            </h4>
                            {milestone.due_date && (
                              <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                <Clock className="w-3.5 h-3.5" />
                                Due: {milestone.due_date}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 sm:text-right">
                          <span className="text-lg font-black text-gray-900">
                            {formatCurrency(milestone.amount, {
                              fromCurrency: contract.currency || "USD",
                            })}
                          </span>
                          {isApproved && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" />{" "}
                              {walletEnabled
                                ? "Approved"
                                : "Work approved, payment handled outside WEYVORA"}
                            </span>
                          )}
                          {isSubmitted && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              <Clock className="w-3.5 h-3.5" /> Work Submitted
                            </span>
                          )}
                          {isRevision && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              Revision Active
                            </span>
                          )}
                          {walletEnabled && isFunded && !isApproved && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <ShieldCheck className="w-3.5 h-3.5" /> Escrow Funded
                            </span>
                          )}
                          {walletEnabled && !isFunded && !isApproved && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                              <Lock className="w-3 h-3" /> Unfunded
                            </span>
                          )}
                          {milestone.status === "in_progress" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                              In Progress
                            </span>
                          )}
                          {milestone.status === "funded" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                              Active &amp; Funded
                            </span>
                          )}
                        </div>
                      </div>

                      {milestone.description && (
                        <p className="text-sm text-gray-600 pl-10">
                          {milestone.description}
                        </p>
                      )}

                      {/* Deliverables / Submission Notes */}
                      {(milestone.submission_notes || milestone.deliverables) && (
                        <div className="ml-10 p-3.5 bg-blue-50/60 border border-blue-100 rounded-lg text-xs space-y-1.5">
                          <p className="font-semibold text-blue-900">
                            Freelancer Submission Details:
                          </p>
                          {milestone.submission_notes && (
                            <p className="text-blue-800">
                              {milestone.submission_notes}
                            </p>
                          )}
                          {milestone.deliverables && (
                            <p className="text-blue-900 font-mono text-[11px] underline">
                              Deliverable: {milestone.deliverables}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Client Wallet Funding / Approval / Revision Action Bar */}
                      {!isApproved && (
                        <div className="pt-2 pl-10 space-y-2">
                          <div className="flex flex-wrap items-center gap-3">
                            {walletEnabled && !isFunded && (
                              <button
                                onClick={() => handleFundMilestone(milestone.id)}
                                disabled={fundingMilestoneId === milestone.id}
                                className="px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-xs font-semibold hover:bg-[#152e55] transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 shadow-sm cursor-pointer"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                                {fundingMilestoneId === milestone.id
                                  ? "Funding Escrow..."
                                  : "Fund Milestone from Wallet"}
                              </button>
                            )}

                            <button
                              onClick={() => handleApproveMilestone(milestone.id)}
                              disabled={(walletEnabled && !isFunded) || approvingMilestoneId === milestone.id}
                              title={walletEnabled && !isFunded ? "Fund milestone from Client Wallet first" : undefined}
                              className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 shadow-sm cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {approvingMilestoneId === milestone.id
                                ? walletEnabled ? "Releasing Funds..." : "Approving..."
                                : walletEnabled ? "Approve & Release Payment" : "Mark work approved"}
                            </button>

                            <button
                              onClick={() => {
                                setActiveRevisionMilestone(milestone);
                                setRevisionNotes("");
                              }}
                              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                              Request Revision
                            </button>
                          </div>

                          {walletEnabled && !isFunded && (
                            <p className="text-[11px] text-amber-800 flex flex-wrap items-center gap-2">
                              <span>
                                Wallet Available: <strong>{walletCurrency} {walletBalance.toFixed(2)}</strong>. Fund this milestone from your Client Wallet before releasing payout.
                              </span>
                              {(needsDepositPrompt || walletBalance < Number(milestone.amount)) && (
                                <Link
                                  href="/dashboard/client/billing"
                                  className="font-bold text-[#1B3A6B] underline hover:text-blue-800"
                                >
                                  Add Funds to Wallet →
                                </Link>
                              )}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Freelancer & Ledger Info */}
        <div className="space-y-6">
          {/* Freelancer Card */}
          {contract.freelancer && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Assigned Freelancer
              </h3>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center text-[#1B3A6B] font-bold text-lg shrink-0">
                  {contract.freelancer.avatar_url ? (
                    <img
                      src={contract.freelancer.avatar_url}
                      alt={contract.freelancer.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    contract.freelancer.full_name?.charAt(0) || "F"
                  )}
                </div>
                <div>
                  <h4 className="text-base font-bold text-gray-900">
                    {contract.freelancer.full_name}
                  </h4>
                  <p className="text-xs text-gray-500 line-clamp-1">
                    {contract.freelancer.professional_headline || "Freelance Specialist"}
                  </p>
                  {contract.freelancer.country && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      {contract.freelancer.country}
                    </p>
                  )}
                </div>
              </div>

              {contract.freelancer.rating && (
                <div className="flex items-center gap-2 p-2.5 bg-amber-50 rounded-xl text-xs text-amber-800">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <span className="font-bold">
                    {Number(contract.freelancer.rating).toFixed(1)} / 5.0
                  </span>
                  <span className="text-amber-600">
                    ({contract.freelancer.review_count || 0} reviews)
                  </span>
                </div>
              )}

              <div className="pt-2">
                <Link
                  href={contract.freelancer?.id ? `/freelancers/${contract.freelancer.id}` : "/freelancers"}
                  className="w-full py-2 px-3 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  View Public Profile
                  <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
                </Link>
              </div>
            </div>
          )}

          {/* Existing Review Card */}
          {contract.existingReview && (
            <div className="bg-amber-50/50 rounded-2xl border border-amber-200 p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                  Your Public Review
                </h3>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < contract.existingReview!.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-900">
                "{contract.existingReview.title}"
              </p>
              <p className="text-xs text-gray-600 leading-relaxed italic">
                "{contract.existingReview.comment}"
              </p>
            </div>
          )}

          {/* Early Access Payment Notice */}
          <div className="bg-gradient-to-br from-[#1B3A6B] to-[#0A2540] rounded-2xl p-6 text-white shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <h4 className="text-base font-bold">
              {walletEnabled ? "WEYVORA Escrow" : "Direct Payment During Early Access"}
            </h4>
            <p className="text-xs text-blue-100 leading-relaxed">
              {walletEnabled
                ? "Your deposited funds are released only when you inspect and approve completed deliverables."
                : "Early access is free. Matching is supported by our team, and payment is made directly to the freelancer outside WEYVORA after you approve work."}
            </p>
          </div>
        </div>
      </div>

      {/* Revision Modal */}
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

            <form onSubmit={handleSendRevision} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Revision Instructions & Details
                </label>
                <textarea
                  rows={4}
                  required
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  placeholder="Specify exact changes needed before this milestone can be signed off..."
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

      {/* Review Freelancer Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                Review & Rate Freelancer
              </h3>
              <button
                onClick={() => setShowReviewModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* Star Rating Selector */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-2">
                  Overall Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-200"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm font-bold text-gray-700 ml-2">
                    {reviewRating} of 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="e.g., Exceptional technical execution and timely delivery"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Written Feedback
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share details on code quality, responsiveness, domain expertise..."
                  className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="px-5 py-2 bg-[#1B3A6B] text-white rounded-xl text-sm font-semibold hover:bg-[#152e55] transition-colors disabled:opacity-50"
                >
                  {isSubmittingReview ? "Submitting..." : "Post Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

