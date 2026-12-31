"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Star,
  Award,
  Calendar,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  Bookmark,
  MessageSquare,
  FileCheck2,
  Loader2,
  Check,
  AlertCircle,
  ExternalLink,
  Wallet,
  ShieldAlert,
  X,
  ArrowRight,
} from "lucide-react";
import {
  shortlistProposal,
  rejectProposal,
  acceptProposalAndCreateContract,
  toggleSaveFreelancer,
  type ClientWalletCoverageResult,
} from "@/app/actions/client";
import { useCurrency } from "@/components/providers/CurrencyProvider";

interface ProposalDetailsViewProps {
  proposal: any;
  project: any;
  freelancer: any;
  certificates: any[];
  initialWalletCoverage?: ClientWalletCoverageResult | null;
  walletEnabled?: boolean;
}

export default function ProposalDetailsView({
  proposal,
  project,
  freelancer,
  certificates,
  initialWalletCoverage = null,
  walletEnabled = false,
}: ProposalDetailsViewProps) {
  const router = useRouter();
  const { formatCurrency } = useCurrency();

  const [status, setStatus] = React.useState(proposal.status);
  const [loadingAction, setLoadingAction] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isSaved, setIsSaved] = React.useState(false);
  const [walletModalCoverage, setWalletModalCoverage] =
    React.useState<ClientWalletCoverageResult | null>(null);
  const actionLockRef = React.useRef(false);

  const isShortlisted = status === "shortlisted";
  const isAwarded = status === "awarded";
  const isRejected = status === "rejected";

  async function handleShortlist() {
    if (actionLockRef.current || loadingAction) return;
    actionLockRef.current = true;
    setLoadingAction("shortlist");
    setErrorMsg(null);
    try {
      const res = await shortlistProposal(proposal.id, !isShortlisted);
      setStatus(res.status);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update shortlist status.");
    } finally {
      actionLockRef.current = false;
      setLoadingAction(null);
    }
  }

  async function handleReject() {
    if (actionLockRef.current || loadingAction) return;
    actionLockRef.current = true;
    setLoadingAction("reject");
    setErrorMsg(null);
    try {
      await rejectProposal(proposal.id);
      setStatus("rejected");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to reject proposal.");
    } finally {
      actionLockRef.current = false;
      setLoadingAction(null);
    }
  }

  async function handleAccept() {
    if (actionLockRef.current || loadingAction) return;
    actionLockRef.current = true;
    setLoadingAction("accept");
    setErrorMsg(null);
    try {
      const res = await acceptProposalAndCreateContract(proposal.id);
      if (res.requiresMinimumDeposit && res.walletCoverage) {
        setWalletModalCoverage(res.walletCoverage);
        actionLockRef.current = false;
        setLoadingAction(null);
        return;
      }
      if (!res.success) {
        setErrorMsg(res.error || "Unable to approve proposal.");
        actionLockRef.current = false;
        setLoadingAction(null);
        return;
      }
      if (res.contractId) {
        router.push(`/dashboard/client/contracts/${res.contractId}`);
      } else {
        actionLockRef.current = false;
        setLoadingAction(null);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to accept proposal.");
      actionLockRef.current = false;
      setLoadingAction(null);
    }
  }

  async function handleSaveTalent() {
    if (actionLockRef.current || loadingAction) return;
    actionLockRef.current = true;
    setLoadingAction("save");
    try {
      const res = await toggleSaveFreelancer(freelancer.id);
      setIsSaved(res.isSaved);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      actionLockRef.current = false;
      setLoadingAction(null);
    }
  }

  const initials = freelancer.full_name
    ? freelancer.full_name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : "FL";

  return (
    <div className="space-y-6">
      {/* Error alert */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 text-red-800 border border-red-200 text-xs sm:text-sm font-medium flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="underline text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Header / Status Banner */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="h-16 w-16 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1B3A6B] font-extrabold text-xl shrink-0 overflow-hidden relative">
            {freelancer.avatar_url ? (
              <Image src={freelancer.avatar_url} alt={freelancer.full_name} fill className="object-cover" sizes="64px" />
            ) : (
              <span>{initials}</span>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link href={`/freelancers/${freelancer.id}`} className="hover:text-blue-700 hover:underline">
                <h1 className="text-xl font-bold text-gray-900">{freelancer.full_name}</h1>
              </Link>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                <ShieldCheck className="h-3 w-3" /> Verified Pro
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                status === "awarded"
                  ? "bg-purple-100 text-purple-800"
                  : status === "shortlisted"
                  ? "bg-blue-100 text-blue-800"
                  : status === "rejected"
                  ? "bg-gray-100 text-gray-600"
                  : "bg-amber-100 text-amber-800"
              }`}>
                {status}
              </span>
            </div>
            <p className="text-xs text-gray-600 font-medium">{freelancer.professional_headline}</p>
            <p className="text-xs text-gray-400">
              {freelancer.country || "Global Remote"} • ★ {freelancer.rating ? Number(freelancer.rating).toFixed(1) : "5.0"} ({freelancer.review_count || 0} reviews) • {formatCurrency(freelancer.hourly_rate || 85, { fromCurrency: freelancer.currency || "USD" })}/hr
            </p>
          </div>
        </div>

        {/* Pricing Box */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 sm:text-right shrink-0">
          <span className="block text-[11px] text-gray-500 uppercase font-semibold">
            {project?.project_type === "hourly" ? "Proposed Hourly Rate" : "Proposed Contract Bid"}
          </span>
          <span className="text-2xl font-extrabold text-gray-900 block font-mono">
            {formatCurrency(proposal.bid_amount, {
              fromCurrency: proposal.currency || "USD",
              showOriginal: true,
            })}{project?.project_type === "hourly" ? "/hr" : ""}
          </span>
          <span className="text-xs text-gray-500 flex items-center sm:justify-end gap-1 mt-0.5">
            <Clock className="h-3.5 w-3.5 text-gray-400" />
            {project?.project_type === "hourly" ? "Estimated engagement:" : "Estimated delivery:"}{" "}
            <strong>
              {proposal.delivery_days} {proposal.delivery_days === 1 ? "day" : "days"}
            </strong>
          </span>
        </div>
      </div>

      {/* Grid: Details & Right Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Proposal Content & Credentials */}
        <div className="lg:col-span-2 space-y-6">
          {/* Cover Letter */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              Candidate Proposal &amp; Technical Approach
            </h2>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-150 text-xs sm:text-sm text-gray-800 leading-relaxed whitespace-pre-line">
              {proposal.cover_letter}
            </div>
          </div>

          {/* Proctored Skill Credentials */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#1B3A6B]" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                Proctored Technical Benchmark Certificates
              </h2>
            </div>

            {certificates.length === 0 ? (
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-150 text-xs text-gray-500">
                Candidate holds standard platform verification. Technical assessments pending submission.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {certificates.map((cert) => (
                  <div key={cert.id} className="p-3.5 rounded-lg border border-blue-100 bg-blue-50/50 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-blue-950">{cert.skill_name}</h4>
                      <p className="text-[11px] text-blue-800">
                        Score: <strong>{cert.score || cert.percentage}%</strong> ({cert.achievement_level || "Verified"})
                      </p>
                    </div>
                    <Link
                      href={`/verify/certificate/${cert.certificate_id}`}
                      target="_blank"
                      className="text-[10px] font-mono px-2 py-0.5 bg-white rounded border border-blue-200 text-blue-700 hover:underline inline-flex items-center gap-1"
                    >
                      Verify <ExternalLink className="h-2.5 w-2.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* About Freelancer */}
          {freelancer.bio && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-2">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                About the Engineer
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {freelancer.bio}
              </p>
            </div>
          )}
        </div>

        {/* Right Col: Client Actions */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider pb-3 border-b border-gray-100">
              Proposal Decision Actions
            </h3>

            {isAwarded ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Proposal Accepted &amp; Contract Active</span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  This freelancer was hired for this project. Milestone 1 is in progress.
                </p>
                <Link
                  href="/dashboard/client/contracts"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-950 underline pt-1"
                >
                  View Contract &amp; Milestones &rarr;
                </Link>
              </div>
            ) : isRejected ? (
              <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 text-gray-600 text-xs">
                This proposal has been rejected. The candidate was notified.
              </div>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={Boolean(loadingAction)}
                  onClick={handleAccept}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  {loadingAction === "accept" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Creating Contract...</span>
                    </>
                  ) : (
                    <>
                      <FileCheck2 className="h-4 w-4" />
                      <span>Accept Proposal &amp; Hire Talent</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={Boolean(loadingAction)}
                  onClick={handleShortlist}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                    isShortlisted
                      ? "bg-blue-50 text-blue-800 border-blue-200"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isShortlisted ? "fill-blue-600 text-blue-600" : ""}`} />
                  <span>{isShortlisted ? "Remove from Shortlist" : "Shortlist Candidate"}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(loadingAction)}
                  onClick={handleReject}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject Proposal</span>
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-gray-100 space-y-2">
              {status !== "withdrawn" && (
                <Link
                  href={`/dashboard/client/messages?proposalId=${proposal.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-gray-500" />
                  <span>Message Candidate</span>
                </Link>
              )}

              <button
                type="button"
                onClick={handleSaveTalent}
                disabled={loadingAction === "save"}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-[#1B3A6B] text-[#1B3A6B]" : "text-gray-500"}`} />
                <span>{isSaved ? "Saved in Talent Bookmarks" : "Save to My Talent"}</span>
              </button>
            </div>

            {!isAwarded && !isRejected && walletEnabled && initialWalletCoverage && (
              <div
                className={`p-3 rounded-lg border text-[11px] space-y-1 ${
                  initialWalletCoverage.eligible
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5" />
                    30% Wallet Requirement
                  </span>
                  <span>{initialWalletCoverage.eligible ? "Met" : "Top-up needed"}</span>
                </div>
                <p className="text-[11px] opacity-90">
                  Required to hire:{" "}
                  <strong>
                    {formatCurrency(initialWalletCoverage.requiredAmount, {
                      fromCurrency: initialWalletCoverage.currency,
                    })}
                  </strong>{" "}
                  • Available:{" "}
                  <strong>
                    {initialWalletCoverage.walletCurrency}{" "}
                    {initialWalletCoverage.walletAvailableNative.toFixed(2)}
                  </strong>
                </p>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-500 space-y-2 leading-relaxed">
            <h4 className="font-bold text-gray-900 text-xs">
              {walletEnabled ? "Standard Milestone Escrow" : "Early Access Terms"}
            </h4>
            <p>
              {walletEnabled
                ? "To protect both you and the freelancer from fraud or future disputes, WEYVORA requires at least 30% of the contract value in your Client Wallet before hiring. Funds remain in escrow until you approve completed deliverables."
                : "Early access is free. Matching is done by our team, and payment is made directly to the freelancer outside WEYVORA once you accept a proposal and approve work."}
            </p>
          </div>
        </div>
      </div>

      {/* 30% Minimum Wallet Coverage Popup Modal */}
      {walletEnabled && walletModalCoverage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-coverage-modal-title"
          onClick={() => setWalletModalCoverage(null)}
        >
          <div
            className="bg-white rounded-2xl border border-gray-200 shadow-2xl max-w-lg w-full p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3
                    id="wallet-coverage-modal-title"
                    className="text-base font-bold text-gray-900"
                  >
                    30% Minimum Wallet Balance Required
                  </h3>
                  <p className="text-xs text-gray-500">
                    Escrow Security &amp; Dispute Protection Policy
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWalletModalCoverage(null)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg cursor-pointer"
                aria-label="Close popup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 space-y-2 leading-relaxed">
              <p className="font-bold text-amber-900">
                Why WEYVORA keeps at least 30% of the project amount in your wallet:
              </p>
              <p>
                To protect both you and the freelancer from potential fraud, sudden cancellations, or financial disputes later in the project, WEYVORA requires at least <strong>30% of the total project value</strong> to be held in your Client Wallet before you approve a candidate.
              </p>
              <p>
                Keeping this 30% reserve in your wallet safeguards your project continuity and ensures no payment dispute arises for either you or the freelancer.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                <span className="text-[11px] text-gray-500 block">Project / Contract Value</span>
                <span className="text-sm font-bold text-gray-900 font-mono">
                  {formatCurrency(walletModalCoverage.totalAmount, {
                    fromCurrency: walletModalCoverage.currency,
                  })}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                <span className="text-[11px] text-blue-800 block">Minimum Required (30%)</span>
                <span className="text-sm font-bold text-[#1B3A6B] font-mono">
                  {formatCurrency(walletModalCoverage.requiredAmount, {
                    fromCurrency: walletModalCoverage.currency,
                  })}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                <span className="text-[11px] text-gray-500 block">Your Wallet Available</span>
                <span className="text-sm font-bold text-gray-900 font-mono">
                  {walletModalCoverage.walletCurrency}{" "}
                  {walletModalCoverage.walletAvailableNative.toFixed(2)}
                </span>
                {walletModalCoverage.walletCurrency !== walletModalCoverage.currency && (
                  <span className="text-[10px] text-gray-500 block">
                    ≈ {walletModalCoverage.currency} {walletModalCoverage.availableAmount.toFixed(2)}
                  </span>
                )}
              </div>
              <div className="p-3 rounded-xl bg-red-50/70 border border-red-200">
                <span className="text-[11px] text-red-700 block">Minimum Shortfall Needed</span>
                <span className="text-sm font-bold text-red-700 font-mono">
                  {formatCurrency(walletModalCoverage.shortfallAmount, {
                    fromCurrency: walletModalCoverage.currency,
                  })}
                </span>
                {walletModalCoverage.walletCurrency !== walletModalCoverage.currency && (
                  <span className="text-[10px] text-red-600 block">
                    ≈ {walletModalCoverage.walletCurrency}{" "}
                    {walletModalCoverage.shortfallInWalletCurrency.toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setWalletModalCoverage(null)}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <Link
                href="/dashboard/client/billing"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>Add Funds to Wallet</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

