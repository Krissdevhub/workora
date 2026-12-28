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
  Check,
  HelpCircle,
  Eye,
  FileText,
  AlertCircle,
  Home,
} from "lucide-react";
import { toast } from "sonner";
import {
  getExamSession,
  saveAssessmentAnswer,
  updateExamCurrentIndex,
  finalizeExamAttempt,
} from "@/app/actions/assessments";
import type {
  AssessmentMode,
  IntegrityEvent,
  IntegrityMetrics,
  IntegrityReviewStatus,
} from "@/lib/proctoring";

interface QuestionItem {
  id: string;
  index: number;
  question: string;
  codeSnippet?: string;
  options: { key: string; text: string }[];
  points: number;
  difficulty?: string;
}

export default function ExamSessionPage() {
  const params = useParams();
  const router = useRouter();
  const attemptId = params?.attemptId as string;

  // Session state loaded from server
  const [loading, setLoading] = React.useState(true);
  const [sessionData, setSessionData] = React.useState<any | null>(null);
  const [questions, setQuestions] = React.useState<QuestionItem[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = React.useState(0);

  // Server-authoritative timer
  const [timeLeft, setTimeLeft] = React.useState<number>(0);
  const [saveStatus, setSaveStatus] = React.useState<"idle" | "saving" | "saved">("idle");

  // Submission & Result state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showSubmitModal, setShowSubmitModal] = React.useState(false);
  const [examResult, setExamResult] = React.useState<any | null>(null);

  // Proctoring telemetry (Certificate mode)
  const [isBlurredOrExited, setIsBlurredOrExited] = React.useState(false);
  const [pauseReason, setPauseReason] = React.useState("");
  const [proctoringEvents, setProctoringEvents] = React.useState<IntegrityEvent[]>([]);
  const [metrics, setMetrics] = React.useState<IntegrityMetrics>({
    fullscreenExits: 0,
    focusLostCount: 0,
    totalDurationAwaySeconds: 0,
    clipboardAttempts: 0,
    screenshotSignals: 0,
  });

  const awayStartTimeRef = React.useRef<number | null>(null);

  // Helper to record an integrity event in certificate mode
  const logIntegrityEvent = React.useCallback(
    (type: IntegrityEvent["type"], detail: string, durationSec: number = 0) => {
      const occurrenceCount =
        type === "FULLSCREEN_EXIT"
          ? metrics.fullscreenExits + 1
          : type === "WINDOW_BLUR" || type === "VISIBILITY_HIDDEN"
          ? metrics.focusLostCount + 1
          : metrics.clipboardAttempts + 1;

      const severity =
        occurrenceCount > 3 || durationSec > 25
          ? "HIGH"
          : occurrenceCount > 1 || durationSec > 10
          ? "MEDIUM"
          : "LOW";

      const newEvent: IntegrityEvent = {
        id: `ev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        type,
        severity,
        timestamp: new Date().toISOString(),
        durationSeconds: durationSec > 0 ? durationSec : undefined,
        detail,
      };

      setProctoringEvents((prev) => [...prev, newEvent]);
    },
    [metrics]
  );

  // 1. Load initial exam session on mount
  React.useEffect(() => {
    async function loadSession() {
      try {
        const res = await getExamSession(attemptId);
        if (res.error) {
          toast.error(res.error);
          setLoading(false);
          return;
        }

        if (res.isFinalized) {
          // Attempt was already submitted or expired
          setExamResult({
            ...res.attempt,
            expired: res.expired,
          });
          setLoading(false);
          return;
        }

        const sess = res.session;
        if (!sess) {
          toast.error("Failed to load exam session.");
          setLoading(false);
          return;
        }

        setSessionData(sess);
        const qList = (sess.questions || []) as QuestionItem[];
        setQuestions(qList);
        setAnswers(sess.savedAnswers || {});
        setTimeLeft(sess.remainingSeconds || 0);

        // Restore last viewed question index from server-authoritative session
        if (typeof sess.currentQuestionIndex === "number" && sess.currentQuestionIndex >= 0) {
          const maxIdx = Math.max(0, qList.length - 1);
          setCurrentIdx(Math.min(sess.currentQuestionIndex, maxIdx));
        }

        setLoading(false);

        // If certificate mode, prompt/request fullscreen
        if (sess.mode === "certificate") {
          try {
            if (document.documentElement.requestFullscreen) {
              await document.documentElement.requestFullscreen();
            }
          } catch {
            // Browser user-gesture restrictions may require user click
          }
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to load examination.");
        setLoading(false);
      }
    }
    loadSession();
  }, [attemptId]);

  // 2. Server-Authoritative Countdown Timer
  React.useEffect(() => {
    if (loading || examResult || isSubmitting || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleAutoExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, examResult, isSubmitting, timeLeft]);

  // 3. Proctoring Event Listeners (Certificate Mode only)
  React.useEffect(() => {
    if (loading || examResult || sessionData?.mode !== "certificate") return;

    const handleFullscreenChange = () => {
      const isFs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement
      );

      if (!isFs) {
        const exitCount = metrics.fullscreenExits + 1;
        setMetrics((m) => ({ ...m, fullscreenExits: exitCount }));
        logIntegrityEvent("FULLSCREEN_EXIT", `Fullscreen exited (Exit #${exitCount})`);
        setPauseReason(`Fullscreen Exited (Exit #${exitCount} of 4 allowed). Return to fullscreen to continue.`);
        setIsBlurredOrExited(true);
        if (!awayStartTimeRef.current) {
          awayStartTimeRef.current = Date.now();
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        awayStartTimeRef.current = Date.now();
        const focusLost = metrics.focusLostCount + 1;
        setMetrics((m) => ({ ...m, focusLostCount: focusLost }));
        logIntegrityEvent("VISIBILITY_HIDDEN", `Browser tab hidden or minimized (Occurrence #${focusLost})`);
        setPauseReason("Browser tab was switched or minimized. Questions paused to protect exam integrity.");
        setIsBlurredOrExited(true);
      } else {
        if (awayStartTimeRef.current) {
          const duration = Math.max(1, Math.round((Date.now() - awayStartTimeRef.current) / 1000));
          setMetrics((m) => ({ ...m, totalDurationAwaySeconds: m.totalDurationAwaySeconds + duration }));
          logIntegrityEvent("VISIBILITY_VISIBLE", `Candidate returned after ${duration}s away.`, duration);
          awayStartTimeRef.current = null;
        }
      }
    };

    const handleWindowBlur = () => {
      if (!awayStartTimeRef.current) {
        awayStartTimeRef.current = Date.now();
      }
      const focusLost = metrics.focusLostCount + 1;
      setMetrics((m) => ({ ...m, focusLostCount: focusLost }));
      logIntegrityEvent("WINDOW_BLUR", `Assessment window lost focus (Occurrence #${focusLost})`);
      setPauseReason("Assessment window lost focus. Return to window to resume.");
      setIsBlurredOrExited(true);
    };

    const handleWindowFocus = () => {
      if (awayStartTimeRef.current) {
        const duration = Math.max(1, Math.round((Date.now() - awayStartTimeRef.current) / 1000));
        setMetrics((m) => ({ ...m, totalDurationAwaySeconds: m.totalDurationAwaySeconds + duration }));
        logIntegrityEvent("WINDOW_FOCUS", `Window regained focus after ${duration}s.`, duration);
        awayStartTimeRef.current = null;
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      setMetrics((m) => ({ ...m, clipboardAttempts: m.clipboardAttempts + 1 }));
      logIntegrityEvent("COPY_ATTEMPT", "Intercepted unauthorized clipboard copy attempt.");
      toast.error("Copying content is disabled during verified assessments.");
    };

    const handleCut = (e: ClipboardEvent) => {
      e.preventDefault();
      setMetrics((m) => ({ ...m, clipboardAttempts: m.clipboardAttempts + 1 }));
      logIntegrityEvent("CUT_ATTEMPT", "Intercepted unauthorized cut attempt.");
      toast.error("Cut operations are disabled during verified assessments.");
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      setMetrics((m) => ({ ...m, clipboardAttempts: m.clipboardAttempts + 1 }));
      logIntegrityEvent("PASTE_ATTEMPT", "Intercepted unauthorized paste attempt.");
      toast.error("Pasting content is prohibited during verified assessments.");
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      logIntegrityEvent("CONTEXT_MENU", "Right-click context menu intercepted.");
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const isPrintScreen = e.key === "PrintScreen";
      const isMacScreenshot = (e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === "3" || e.key === "4");
      const isWinSnipping = (e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "s";

      if (isPrintScreen || isMacScreenshot || isWinSnipping) {
        setMetrics((m) => ({ ...m, screenshotSignals: m.screenshotSignals + 1 }));
        logIntegrityEvent("SCREENSHOT_SIGNAL", `Detected screenshot key signal (${e.key}).`);
        toast.warning("Screenshot shortcuts are logged during Verified Assessments.");
      }

      if ((e.ctrlKey || e.metaKey) && ["c", "v", "x"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        setMetrics((m) => ({ ...m, clipboardAttempts: m.clipboardAttempts + 1 }));
        logIntegrityEvent("KEY_SHORTCUT_BLOCKED", `Blocked shortcut (${e.ctrlKey ? "Ctrl" : "Cmd"}+${e.key.toUpperCase()}).`);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("cut", handleCut);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("cut", handleCut);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, examResult, sessionData, metrics, logIntegrityEvent]);

  // Re-enter Fullscreen Handler
  async function handleResumeAssessment() {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // ignore
    }
    setIsBlurredOrExited(false);
    awayStartTimeRef.current = null;
    toast.success("Exam session resumed.");
  }

  // Answer Selection with Immediate Server Auto-Save
  async function handleSelectAnswer(questionId: string, answerKey: string) {
    // 1. Update local state immediately for instant feedback
    setAnswers((prev) => ({ ...prev, [questionId]: answerKey }));
    setSaveStatus("saving");

    // 2. Persist to database immediately
    try {
      const res = await saveAssessmentAnswer(attemptId, questionId, answerKey);
      if (res.error) {
        toast.error(res.error);
        setSaveStatus("idle");
      } else {
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      }
    } catch {
      setSaveStatus("idle");
    }
  }

  // Server-Authoritative Question Navigation Handler
  const handleNavigateQuestion = React.useCallback(
    (targetIdx: number) => {
      if (questions.length === 0) return;
      const safeIdx = Math.max(0, Math.min(questions.length - 1, targetIdx));
      setCurrentIdx(safeIdx);

      // Asynchronously persist navigation index server-side so refresh/reconnect returns to this question
      updateExamCurrentIndex(attemptId, safeIdx).catch((err) => {
        console.error("Failed to persist question navigation index:", err);
      });
    },
    [attemptId, questions.length]
  );

  // Auto-expire Handler when timer hits 0
  async function handleAutoExpire() {
    toast.warning("Time limit reached. Finalizing examination with your saved answers...");
    await handleFinalize(true);
  }

  // Finalize Submission Handler
  async function handleFinalize(isAutoExpire: boolean = false) {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setShowSubmitModal(false);

    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }

      const res = await finalizeExamAttempt(attemptId, {
        proctoringData:
          sessionData?.mode === "certificate"
            ? {
                events: proctoringEvents,
                metrics,
              }
            : undefined,
      });

      if (res.error) {
        toast.error(res.error);
        setIsSubmitting(false);
        return;
      }

      setExamResult(res);
      if (isAutoExpire) {
        toast.info("Exam submitted automatically upon time expiration.");
      } else {
        toast.success("Examination submitted and scored successfully!");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to finalize examination.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function formatTime(seconds: number) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
        <div className="h-10 w-10 rounded-xl bg-[#1B3A6B] text-white flex items-center justify-center font-bold text-lg">
          W
        </div>
        <Loader2 className="h-6 w-6 animate-spin text-[#1B3A6B]" />
        <p className="text-xs font-semibold text-[#7A7670]">
          Preparing secure examination environment...
        </p>
      </div>
    );
  }

  // Finalized / Completed Result View
  if (examResult) {
    const passed = examResult.passed;
    const score = examResult.score ?? examResult.percentage ?? 0;
    const isCertMode = sessionData?.mode === "certificate" || examResult.certificateId;

    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 bg-[#F8F7F4]">
        <div className="card p-8 bg-white border border-[#E5E3DC] shadow-lg max-w-xl w-full text-center space-y-6">
          <div className="flex justify-center">
            {passed ? (
              <div className="h-16 w-16 rounded-full bg-[#F0F9F4] text-[#1A7A4A] flex items-center justify-center border-2 border-[#A7D9BC]">
                <Award className="h-9 w-9" />
              </div>
            ) : (
              <div className="h-16 w-16 rounded-full bg-[#FEF0F0] text-[#7A1A1A] flex items-center justify-center border-2 border-[#F5A8A8]">
                <XCircle className="h-9 w-9" />
              </div>
            )}
          </div>

          <div>
            <Badge variant={passed ? "green" : "red"} size="md">
              {passed ? "EVALUATION PASSED" : "ASSESSMENT INCOMPLETE"}
            </Badge>
            <h1 className="text-3xl font-extrabold text-[#1A1915] mt-3">
              Your Score: {score}%
            </h1>
            <p className="text-xs text-[#7A7670] mt-1">
              Passing threshold: {sessionData?.passingScore || 70}% • Exam Finalized
            </p>
          </div>

          {examResult.expired && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 text-left">
              <strong>Notice:</strong> This attempt was finalized automatically when the 35-minute timer expired.
            </div>
          )}

          {passed && examResult.certificateId ? (
            <div className="p-5 rounded-xl bg-[#F0F9F4] border border-[#A7D9BC] space-y-2 text-left text-xs">
              <div className="flex items-center gap-2 text-[#1A7A4A] font-bold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                <span>Verified Certificate Successfully Issued!</span>
              </div>
              <p className="text-[#4A4740] leading-relaxed">
                An authentic public credential has been permanently generated and attached to your profile.
              </p>
              <div className="pt-2">
                <Link href={`/verify/certificate/${examResult.certificateId}`}>
                  <Button variant="primary" size="sm">
                    View Public Certificate <ExternalLink className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          ) : passed && !examResult.certificateId ? (
            <div className="p-5 rounded-xl bg-[#F0F5FD] border border-[#C5D2E8] space-y-1.5 text-left text-xs text-[#1B3A6B]">
              <p className="font-bold flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" /> Practice Evaluation Complete
              </p>
              <p className="leading-relaxed text-[#4A4740]">
                Practice mode evaluations are strictly private and do not issue public certificates. When you feel ready, take the Proctored Verified Assessment to earn an official credential for your profile.
              </p>
            </div>
          ) : !passed ? (
            <div className="p-5 rounded-xl bg-[#FEF0F0] border border-[#F5A8A8] space-y-1.5 text-left text-xs text-[#7A1A1A]">
              <p className="font-bold">Result kept private.</p>
              <p className="leading-relaxed">
                Scores below passing threshold are never displayed publicly. Under WEYVORA&apos;s retake policy, verified credentials have a 7-day cooldown, while practice tests remain accessible anytime.
              </p>
            </div>
          ) : null}

          <div className="pt-4 border-t border-[#E5E3DC] flex items-center justify-center gap-3">
            <Link href="/dashboard/freelancer/assessments">
              <Button variant="primary" size="md">
                Return to Assessment Center
              </Button>
            </Link>
            <Link href="/dashboard/freelancer">
              <Button variant="ghost" size="md">
                Go to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;

  // Active Examination View
  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F8F7F4] ${
        sessionData?.mode === "certificate" ? "select-none" : ""
      }`}
    >
      {/* 1. Dedicated Examination Header Bar (Zero Dashboard Nav) */}
      <header className="h-16 bg-white border-b border-[#E5E3DC] px-4 sm:px-8 flex items-center justify-between shrink-0 shadow-xs">
        {/* Left: Small Logo & Assessment Title */}
        <div className="flex items-center gap-3">
          <div
            className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-black shrink-0"
            style={{
              background: "linear-gradient(135deg, #0D1B3E 0%, #1B3A6B 45%, #2563EB 100%)",
            }}
          >
            W
          </div>
          <div>
            <h1 className="text-xs sm:text-sm font-extrabold text-[#1A1915] leading-tight flex items-center gap-2">
              <span>{sessionData?.assessmentTitle || "WEYVORA Skill Evaluation"}</span>
              {sessionData?.mode === "certificate" ? (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#F0F9F4] text-[#1A7A4A] border border-[#A7D9BC]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1A7A4A] animate-pulse" />
                  Proctored
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[#F0F5FD] text-[#1B3A6B] border border-[#C5D2E8]">
                  Practice Mode
                </span>
              )}
            </h1>
            <p className="text-[11px] text-[#7A7670]">
              Standardized Technical Examination • 30 Questions
            </p>
          </div>
        </div>

        {/* Center/Right: Save Status, Timer & Submit CTA */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Real-time Save Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#7A7670] min-w-[70px]">
            {saveStatus === "saving" ? (
              <span className="flex items-center gap-1 text-[#1B3A6B]">
                <Loader2 className="h-3 w-3 animate-spin" /> Saving...
              </span>
            ) : saveStatus === "saved" ? (
              <span className="flex items-center gap-1 text-[#1A7A4A] font-semibold">
                <Check className="h-3.5 w-3.5" /> Saved
              </span>
            ) : (
              <span className="text-[#A09D95]">Auto-saved</span>
            )}
          </div>

          {/* Server-Authoritative Timer */}
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono font-bold text-xs sm:text-sm shadow-2xs ${
              timeLeft < 300
                ? "bg-[#FEF0F0] text-[#7A1A1A] border-[#F5A8A8] animate-pulse"
                : "bg-[#EEF2F8] text-[#1B3A6B] border-[#C5D2E8]"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatTime(timeLeft)} remaining</span>
          </div>

          {/* Submit Button */}
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowSubmitModal(true)}
            className="font-bold text-xs"
          >
            Submit Exam
          </Button>
        </div>
      </header>

      {/* 2. Main Exam Body: Split View (Question Card + Question Palette) */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Active Question Workspace (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-sm space-y-6">
            {/* Question Progress Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E3DC]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1B3A6B]">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                {currentQ?.difficulty && (
                  <span className="text-[10px] font-semibold text-[#7A7670] bg-[#F8F7F4] px-2 py-0.5 rounded border border-[#E5E3DC] capitalize">
                    {currentQ.difficulty}
                  </span>
                )}
              </div>

              <span className="text-xs font-semibold text-[#7A7670]">
                {answeredCount} of {questions.length} Answered
              </span>
            </div>

            {/* Question Text */}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1A1915] leading-relaxed">
                {currentQ?.question}
              </h2>
            </div>

            {/* Answer Options */}
            <div className="space-y-3 pt-2">
              {currentQ?.options.map((opt) => {
                const isSelected = answers[currentQ.id] === opt.key;
                return (
                  <div
                    key={opt.key}
                    onClick={() => handleSelectAnswer(currentQ.id, opt.key)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5 text-xs sm:text-sm ${
                      isSelected
                        ? "border-[#1B3A6B] bg-[#EEF2F8] text-[#1B3A6B] font-semibold shadow-xs"
                        : "border-[#E5E3DC] bg-white text-[#4A4740] hover:bg-[#F8F7F4] hover:border-[#C8C4BA]"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        isSelected
                          ? "bg-[#1B3A6B] text-white"
                          : "border border-[#C8C4BA] text-[#7A7670] bg-white"
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{opt.text}</span>
                  </div>
                );
              })}
            </div>

            {/* Navigation Controls */}
            <div className="pt-6 border-t border-[#E5E3DC] flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleNavigateQuestion(currentIdx - 1)}
                disabled={currentIdx === 0}
                className={currentIdx === 0 ? "invisible" : ""}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
              </Button>

              <div className="text-xs text-[#7A7670] hidden sm:block">
                Use buttons or question palette to navigate
              </div>

              {currentIdx === questions.length - 1 ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setShowSubmitModal(true)}
                >
                  Review &amp; Submit <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleNavigateQuestion(currentIdx + 1)}
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Compact 30-Question Palette & Telemetry (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="card p-5 bg-white border border-[#E5E3DC] shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1915]">
                Question Palette
              </h3>
              <span className="text-xs font-semibold text-[#1B3A6B]">
                {answeredCount} / {questions.length} answered
              </span>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-3 text-[11px] text-[#7A7670] pb-2 border-b border-[#E5E3DC]">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md bg-[#1B3A6B]" />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md border border-[#C8C4BA] bg-white" />
                <span>Unanswered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md ring-2 ring-[#2563EB] bg-[#EEF2F8]" />
                <span>Current</span>
              </div>
            </div>

            {/* 30-Question Grid */}
            <div className="grid grid-cols-6 sm:grid-cols-6 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = !!answers[q.id];
                const isCurrent = idx === currentIdx;

                return (
                  <button
                    key={q.id}
                    onClick={() => handleNavigateQuestion(idx)}
                    className={`h-9 rounded-lg font-mono text-xs font-bold transition-all flex items-center justify-center relative ${
                      isCurrent
                        ? "ring-2 ring-[#2563EB] bg-[#EEF2F8] text-[#1B3A6B] shadow-xs"
                        : isAnswered
                        ? "bg-[#1B3A6B] text-white hover:bg-[#152e55]"
                        : "bg-white border border-[#E5E3DC] text-[#7A7670] hover:bg-[#F8F7F4] hover:border-[#C8C4BA]"
                    }`}
                  >
                    {idx + 1}
                    {isAnswered && !isCurrent && (
                      <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#1A7A4A] ring-1 ring-white" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick Completion Progress Bar */}
            <div className="pt-2">
              <div className="h-2 w-full rounded-full bg-[#E5E3DC] overflow-hidden">
                <div
                  className="h-full bg-[#1A7A4A] transition-all duration-300"
                  style={{
                    width: `${Math.round((answeredCount / (questions.length || 30)) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-[10px] text-[#7A7670] mt-1 block text-right font-medium">
                {Math.round((answeredCount / (questions.length || 30)) * 100)}% complete
              </span>
            </div>

            <div className="pt-2 border-t border-[#E5E3DC]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSubmitModal(true)}
                className="w-full text-xs font-semibold justify-center"
              >
                Review &amp; Finalize Assessment
              </Button>
            </div>
          </div>

          {/* Exam Environment Security Indicator */}
          <div className="card p-4 bg-[#FAF9F5] border border-[#E5E3DC] text-[11px] text-[#7A7670] space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-[#1A1915]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1A7A4A]" />
              <span>Dedicated Exam Environment</span>
            </div>
            <p className="leading-relaxed">
              Answers are automatically saved to the WEYVORA server in real time. If your network temporarily disconnects, reopening this URL resumes your session.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="card p-6 bg-white border border-[#E5E3DC] shadow-2xl max-w-md w-full space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#EEF2F8] text-[#1B3A6B] flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1A1915]">
                  Submit Assessment?
                </h3>
                <p className="text-xs text-[#7A7670]">
                  Please verify your answered questions before final submission.
                </p>
              </div>
            </div>

            {/* Answered vs Unanswered Breakdown */}
            <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#4A4740]">Total Questions:</span>
                <strong className="text-[#1A1915] font-mono">{questions.length}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#1A7A4A] font-medium flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Answered:
                </span>
                <strong className="text-[#1A7A4A] font-mono">{answeredCount}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#7A1A1A] font-medium flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> Unanswered:
                </span>
                <strong className="text-[#7A1A1A] font-mono">{unansweredCount}</strong>
              </div>
            </div>

            {unansweredCount > 0 && (
              <p className="text-[11px] text-[#7A1A1A] bg-[#FEF0F0] p-2.5 rounded-lg border border-[#F5A8A8] leading-relaxed">
                <strong>Warning:</strong> You have {unansweredCount} unanswered question{unansweredCount > 1 ? "s" : ""}. Unanswered questions receive 0 points.
              </p>
            )}

            <p className="text-[11px] text-[#7A7670] leading-normal">
              Once submitted, your examination is immediately finalized and cannot be modified or resumed.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5E3DC]">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSubmitModal(false)}
                disabled={isSubmitting}
              >
                Review Questions
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => handleFinalize(false)}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Scoring...
                  </>
                ) : (
                  "Confirm & Finalize Submission"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Fullscreen & Focus Loss Pause Overlay (Certificate Mode) */}
      {isBlurredOrExited && sessionData?.mode === "certificate" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="card p-8 bg-white border-2 border-[#1B3A6B] shadow-2xl max-w-lg w-full text-center space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-[#FEF0F0] text-[#7A1A1A] flex items-center justify-center border-2 border-[#F5A8A8]">
                <ShieldAlert className="h-9 w-9" />
              </div>
            </div>

            <div>
              <Badge variant="amber" size="md">
                ASSESSMENT PAUSED • INTEGRITY EVENT LOGGED
              </Badge>
              <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                Exam Window Focus Lost
              </h2>
              <p className="text-xs text-[#7A7670] mt-1.5 leading-relaxed">
                {pauseReason || "You have exited fullscreen mode or navigated away from the examination window."}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] text-xs text-left space-y-2">
              <div className="flex justify-between">
                <span className="text-[#7A7670]">Fullscreen Exits:</span>
                <span className="font-bold text-[#1A1915]">
                  {metrics.fullscreenExits} / 4 allowed
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A7670]">Total Duration Away:</span>
                <span className="font-bold text-[#1A1915]">
                  {metrics.totalDurationAwaySeconds} seconds
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A7670]">Timer Status:</span>
                <span className="font-bold text-[#1B3A6B]">
                  Countdown continues authoritatively on server
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[#7A7670]">
              To protect the value of your credential, questions remain hidden until you re-enter fullscreen.
            </p>

            <Button
              variant="primary"
              size="lg"
              className="w-full justify-center"
              onClick={handleResumeAssessment}
            >
              <Maximize2 className="h-4 w-4 mr-2" /> Re-enter Fullscreen &amp; Resume Exam
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

