"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Award,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Maximize2,
  AlertTriangle,
  Lock,
  BookOpen,
  Info,
  RotateCcw,
  Eye,
  FileQuestion,
  HelpCircle,
  Scale,
  PlayCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  checkAssessmentEligibility,
  startOrResumeAssessment,
  recordProctoringConsent,
  submitIntegrityAppeal,
} from "@/app/actions/assessments";
import { BASE_ASSESSMENTS } from "@/lib/assessments";
import type { AssessmentMode } from "@/lib/proctoring";

export default function AssessmentModeSelectionPage() {
  const params = useParams();
  const router = useRouter();
  const testId = (params?.id as string) || "nextjs-enterprise";

  const meta =
    BASE_ASSESSMENTS.find((a) => a.id === testId || a.skillSlug === testId) ||
    BASE_ASSESSMENTS[0];

  const [loading, setLoading] = React.useState(true);
  const [consentAgreed, setConsentAgreed] = React.useState(false);
  const [isLaunching, setIsLaunching] = React.useState(false);

  // Eligibility & Cooldown status
  const [eligibility, setEligibility] = React.useState<{
    isEligible: boolean;
    inCooldown?: boolean;
    reason?: string | null;
    nextEligibleAt?: string | null;
    formattedNextEligibleAt?: string | null;
    hasActiveAttempt?: boolean;
    activeAttemptId?: string | null;
    remainingSeconds?: number;
    attemptId?: string | null;
    appealStatus?: string | null;
    error?: string;
  }>({
    isEligible: true,
    inCooldown: false,
  });

  // Appeal Modal State
  const [showAppealModal, setShowAppealModal] = React.useState(false);
  const [appealReason, setAppealReason] = React.useState("");
  const [isSubmittingAppeal, setIsSubmittingAppeal] = React.useState(false);

  // Load eligibility on mount
  React.useEffect(() => {
    async function loadStatus() {
      setLoading(true);
      try {
        const res = await checkAssessmentEligibility(testId, "certificate");
        setEligibility(res);
      } catch (err) {
        console.error("Failed to load assessment eligibility:", err);
      } finally {
        setLoading(false);
      }
    }
    loadStatus();
  }, [testId]);

  // Handle Exam Launch (Practice or Verified Certificate)
  async function handleLaunchExam(mode: AssessmentMode) {
    if (isLaunching) return;

    if (mode === "certificate") {
      if (eligibility.inCooldown) {
        toast.error(
          `Seven-day retake restriction active. Next eligible attempt: ${eligibility.formattedNextEligibleAt || "in 7 days"}.`
        );
        return;
      }

      if (!consentAgreed) {
        toast.error("Please review and agree to the Proctoring Consent Policy before proceeding.");
        return;
      }

      // Record consent on server
      try {
        await recordProctoringConsent(testId);
      } catch {
        // non-fatal
      }
    }

    setIsLaunching(true);
    try {
      const res = await startOrResumeAssessment(testId, mode);

      if (res.error) {
        toast.error(res.error);
        setIsLaunching(false);
        return;
      }

      if (res.attemptId) {
        toast.success(
          res.isResumed
            ? "Resuming your active examination session..."
            : "Examination session initialized. Opening dedicated exam interface..."
        );
        // Redirect directly to the dedicated distraction-free exam route
        router.push(`/exam/${res.attemptId}`);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to start examination.");
      setIsLaunching(false);
    }
  }

  // Handle Appeal Submission
  async function handleAppealSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!eligibility.attemptId || !appealReason.trim()) {
      toast.error("Please provide a detailed explanation for your appeal.");
      return;
    }

    setIsSubmittingAppeal(true);
    try {
      const res = await submitIntegrityAppeal(eligibility.attemptId, appealReason);
      if (res.success) {
        toast.success("Your appeal has been submitted for administrator review. We will evaluate your timeline within 24-48 hours.");
        setShowAppealModal(false);
        setAppealReason("");
        setEligibility((prev) => ({ ...prev, appealStatus: "SUBMITTED" }));
      } else {
        toast.error("Failed to submit appeal. Please try again.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Error submitting appeal.");
    } finally {
      setIsSubmittingAppeal(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-[#1B3A6B]" />
        <p className="text-xs font-semibold text-[#7A7670]">
          Verifying assessment eligibility and session state...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 space-y-8">
      {/* Header Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/freelancer/assessments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A7670] hover:text-[#1A1915] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Assessment Center
        </Link>
        <Badge variant="blue" size="md">
          {meta.category} • {meta.difficulty}
        </Badge>
      </div>

      {/* Active In-Progress Attempt Banner */}
      {eligibility.hasActiveAttempt && eligibility.activeAttemptId && (
        <div className="p-6 rounded-2xl bg-[#EEF2F8] border-2 border-[#1B3A6B] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#1B3A6B] font-bold text-sm">
              <PlayCircle className="h-5 w-5 animate-pulse" />
              <span>Active Examination Session In Progress</span>
            </div>
            <p className="text-xs text-[#4A4740]">
              You have an active timed exam for this assessment with{" "}
              <strong>
                {Math.ceil((eligibility.remainingSeconds || 0) / 60)} minutes remaining
              </strong>
              . The timer continues server-side until original deadline.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => router.push(`/exam/${eligibility.activeAttemptId}`)}
            className="shrink-0 font-bold text-xs"
          >
            Resume Examination Now <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </div>
      )}

      {/* Title Card */}
      <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B3A6B] block mb-1">
              Workora AI Skill Evaluation Engine
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1915] tracking-tight">
              {meta.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#7A7670] mt-1.5 leading-relaxed max-w-2xl">
              Demonstrate verified domain competency in {meta.skillName}. Choose between an unrestricted practice session or take a proctored assessment to earn an official verified certificate for your profile.
            </p>
          </div>

          <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-[#E5E3DC] pt-4 md:pt-0 md:pl-6 shrink-0">
            <div className="text-center">
              <span className="text-xs text-[#7A7670] block">Duration</span>
              <span className="text-base font-extrabold text-[#1A1915]">{meta.duration}</span>
            </div>
            <div className="h-8 w-px bg-[#E5E3DC]" />
            <div className="text-center">
              <span className="text-xs text-[#7A7670] block">Questions</span>
              <span className="text-base font-extrabold text-[#1A1915]">{meta.questions} MCQs</span>
            </div>
            <div className="h-8 w-px bg-[#E5E3DC]" />
            <div className="text-center">
              <span className="text-xs text-[#7A7670] block">Passing Score</span>
              <span className="text-base font-extrabold text-[#1A7A4A]">{meta.passingScore}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Active Cooldown Banner (if applicable) */}
      {eligibility.inCooldown && (
        <div className="p-6 rounded-2xl bg-[#FEF0F0] border-2 border-[#F5A8A8] space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-[#7A1A1A] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#7A1A1A]">
                Seven-Day Retake Restriction Active
              </h3>
              <p className="text-xs text-[#4A4740] leading-relaxed">
                Under Workora&apos;s Certification Retake Policy, verified certificate attempts have a mandatory 7-day cooldown from the initial start time.
              </p>
              <p className="text-xs font-bold text-[#1A1915] pt-0.5">
                Next eligible attempt:{" "}
                <span className="text-[#7A1A1A]">
                  {eligibility.formattedNextEligibleAt || "in 7 days"}
                </span>
              </p>
              <p className="text-xs text-[#1A7A4A] font-semibold pt-1">
                ✓ Practice Assessments remain 100% accessible anytime with zero restrictions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            {eligibility.appealStatus === "SUBMITTED" ? (
              <span className="text-xs font-bold text-[#1B3A6B] bg-[#EEF2F8] px-3 py-1.5 rounded-lg border border-[#C5D2E8]">
                Appeal Submitted &amp; Under Administrator Review
              </span>
            ) : eligibility.attemptId ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAppealModal(true)}
                className="border-[#F5A8A8] text-[#7A1A1A] hover:bg-[#FEF0F0]"
              >
                Submit Appeal to Administrators
              </Button>
            ) : null}
          </div>
        </div>
      )}

      {/* Assessment Modes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card A: Practice Assessment */}
        <div className="card p-6 sm:p-7 bg-white border border-[#E5E3DC] hover:border-[#C8C4BA] transition-all flex flex-col justify-between shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-11 w-11 rounded-xl bg-[#F0F5FD] text-[#1B3A6B] flex items-center justify-center border border-[#C5D2E8]">
                <BookOpen className="h-5 w-5" />
              </div>
              <Badge variant="blue" size="sm">
                Practice Assessment
              </Badge>
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#1A1915]">Practice Mode</h3>
              <p className="text-xs text-[#7A7670] mt-1">
                Test your domain mastery across {meta.questions} questions in a relaxed, self-paced browser environment.
              </p>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#E5E3DC] text-xs text-[#4A4740]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1A7A4A] shrink-0" />
                <span>Opens dedicated distraction-free exam interface</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1A7A4A] shrink-0" />
                <span>Server-authoritative timer with automatic answer saving</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1A7A4A] shrink-0" />
                <span>No mandatory fullscreen or window restrictions</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1A7A4A] shrink-0" />
                <span>100% private results — never affects your public profile</span>
              </div>
              <div className="flex items-center gap-2 text-[#7A7670]">
                <XCircle className="h-4 w-4 text-[#A09D95] shrink-0" />
                <span>Does NOT issue an official verified certificate</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[#E5E3DC]">
            <Button
              variant="secondary"
              size="lg"
              className="w-full justify-center"
              disabled={isLaunching}
              onClick={() => handleLaunchExam("practice")}
            >
              {isLaunching ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Launching...
                </>
              ) : (
                <>
                  Start Practice Assessment <ArrowRight className="h-4 w-4 ml-1.5" />
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Card B: Verified Certificate Assessment */}
        <div className="card p-6 sm:p-7 bg-[#FAF9F5] border-2 border-[#1B3A6B] flex flex-col justify-between shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-[#1B3A6B] text-white text-[10px] font-extrabold uppercase px-3 py-1 rounded-bl-lg tracking-wider">
            Earn Verified Credential
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-11 w-11 rounded-xl bg-[#1B3A6B] text-white flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <Badge variant="blue" size="sm" className="mr-24">
                Strict Proctoring
              </Badge>
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#1A1915]">
                Verified Certificate Assessment
              </h3>
              <p className="text-xs text-[#7A7670] mt-1">
                Earn an authentic, publicly verifiable credential issued by Workora and attached to your profile.
              </p>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#E5E3DC] text-xs text-[#4A4740]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1A7A4A] shrink-0" />
                <span className="font-semibold text-[#1A1915]">
                  Public verification record issued on pass (≥{meta.passingScore}%)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1A7A4A] shrink-0" />
                <span>Verified Skill badge automatically displayed to employers</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0" />
                <span>Mandatory Fullscreen Mode strictly enforced</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#7A1A1A] shrink-0" />
                <span>Copy/paste and context menu locked</span>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#7A1A1A] shrink-0" />
                <span>Active window focus &amp; tab switch monitoring</span>
              </div>
            </div>

            {/* Comprehensive Proctoring & Cooldown Policy Disclosure */}
            <div className="p-4 rounded-xl bg-white border border-[#C5D2E8] space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#1B3A6B] text-xs">
                <Scale className="h-4 w-4" />
                <span>Proctoring &amp; Retake Policy Disclosure</span>
              </div>
              <ul className="space-y-1 text-[#4A4740] leading-relaxed pl-1 text-[11px]">
                <li>
                  <strong>• Accidental Focus Loss:</strong> Brief accidental focus loss (&lt;5s) or a single inadvertent fullscreen exit does <em>not</em> trigger a cooldown. Questions are paused until you re-enter fullscreen.
                </li>
                <li>
                  <strong>• 7-Day Retake Restriction:</strong> Once started, you cannot launch another attempt for this assessment for <strong>7 days</strong> (applies on submit, abandonment, or expiry).
                </li>
                <li>
                  <strong>• Administrative Appeal:</strong> Involuntary OS popups or crashes can be appealed. Administrators audit event timestamps and can lift cooldowns early.
                </li>
                <li>
                  <strong>• Practice Mode Unaffected:</strong> Practice Assessments remain accessible anytime without cooldown restrictions.
                </li>
              </ul>
            </div>

            {/* Explicit Consent Checkbox */}
            <div className="p-3.5 rounded-xl bg-white border border-[#C5D2E8] space-y-2 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consentAgreed}
                  onChange={(e) => setConsentAgreed(e.target.checked)}
                  disabled={eligibility.inCooldown}
                  className="mt-0.5 h-4 w-4 rounded border-[#C8C4BA] text-[#1B3A6B] focus:ring-[#1B3A6B]"
                />
                <span className="text-[#1A1915] font-medium leading-relaxed">
                  I have read and explicitly agree to the Proctoring &amp; Anti-Cheating Policy (v1.0). I consent to fullscreen enforcement, window focus tracking, and text protection. I understand that the 7-day retake restriction takes effect upon launching this exam.
                </span>
              </label>
            </div>

            {/* Technical Limitation Disclosure */}
            <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E5E3DC] flex items-start gap-2 text-[11px] text-[#7A7670] leading-normal">
              <Info className="h-4 w-4 text-[#7A7670] shrink-0 mt-0.5" />
              <p>
                <strong>Technical Disclosure:</strong> Workora monitors browser events (tab switches, focus loss, fullscreen status). Browser APIs cannot detect external cameras, auxiliary screens, or OS background recording. Professional honesty is required.
              </p>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[#E5E3DC]">
            <Button
              variant="primary"
              size="lg"
              className="w-full justify-center"
              disabled={eligibility.inCooldown || !consentAgreed || isLaunching}
              onClick={() => handleLaunchExam("certificate")}
            >
              {isLaunching ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Launching...
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4 mr-2" />
                  {eligibility.inCooldown
                    ? `In Cooldown until ${eligibility.formattedNextEligibleAt || "7 days"}`
                    : !consentAgreed
                    ? "Agree to Consent to Proceed"
                    : "Enter Fullscreen & Begin Verified Assessment"}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Appeal Modal */}
      {showAppealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xl max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#7A1A1A] font-bold">
                <ShieldAlert className="h-5 w-5" />
                <span>Submit Proctoring Cooldown Appeal</span>
              </div>
              <button
                onClick={() => setShowAppealModal(false)}
                className="text-xs text-[#7A7670] hover:text-[#1A1915]"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#4A4740] leading-relaxed">
              If your proctoring flag was caused by an involuntary OS notification, system crash, or accidental window blur, explain the circumstances below. Administrators review your event timeline and timestamps.
            </p>

            <form onSubmit={handleAppealSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1A1915] mb-1">
                  Explanation of Circumstances
                </label>
                <textarea
                  rows={4}
                  value={appealReason}
                  onChange={(e) => setAppealReason(e.target.value)}
                  placeholder="Provide context regarding the event (e.g., sudden OS notification popup, accidental keyboard shortcut, browser update)..."
                  className="w-full text-xs p-3 rounded-lg border border-[#E5E3DC] focus:outline-hidden focus:ring-2 focus:ring-[#1B3A6B]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5E3DC]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAppealModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmittingAppeal || !appealReason.trim()}
                >
                  {isSubmittingAppeal ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Submitting...
                    </>
                  ) : (
                    "Submit Appeal for Review"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
