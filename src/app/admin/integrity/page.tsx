"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  FileText,
  RotateCcw,
  Loader2,
  ExternalLink,
  ChevronRight,
  User,
  Search,
  Filter,
  MessageSquare,
  Maximize2,
  Lock,
  Database,
  Layers,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  getAdminIntegrityReviews,
  resolveAdminIntegrityReview,
  getQuestionBankInventory,
} from "@/app/actions/assessments";
import type {
  IntegrityReviewStatus,
  IntegrityEvent,
  IntegrityMetrics,
  AttemptProctoringData,
} from "@/lib/proctoring";

export default function AdminIntegrityReviewPage() {
  const [reviews, setReviews] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");

  // Question Bank Inventory state (database-backed)
  const [bankInventory, setBankInventory] = React.useState<any[]>([]);
  const [totalBankQuestions, setTotalBankQuestions] = React.useState(0);

  // Selected review for timeline drawer/modal
  const [selectedReview, setSelectedReview] = React.useState<any | null>(null);
  const [adminNotes, setAdminNotes] = React.useState("");
  const [isResolving, setIsResolving] = React.useState(false);

  const fetchReviews = React.useCallback(async () => {
    setLoading(true);
    try {
      const [res, bankRes] = await Promise.all([
        getAdminIntegrityReviews(),
        getQuestionBankInventory(),
      ]);

      if (res.error) {
        toast.error(res.error);
      } else {
        setReviews(res.reviews || []);
      }

      if (bankRes?.inventory) {
        setBankInventory(bankRes.inventory);
        setTotalBankQuestions(bankRes.totalQuestionsInBank);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load integrity review queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Handle Admin Resolution Action
  async function handleResolve(
    decision: "CLEARED" | "VIOLATION_CONFIRMED" | "LIFT_COOLDOWN"
  ) {
    if (!selectedReview) return;
    setIsResolving(true);

    try {
      const res = await resolveAdminIntegrityReview(
        selectedReview.id,
        decision,
        adminNotes || `Administrator decided: ${decision}`
      );

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          decision === "CLEARED"
            ? "Integrity cleared! Certificate issued and cooldown lifted."
            : decision === "VIOLATION_CONFIRMED"
            ? "Violation confirmed. 7-day cooldown maintained."
            : "Cooldown lifted early. Candidate can retake verified assessment."
        );
        setSelectedReview(null);
        setAdminNotes("");
        await fetchReviews();
      }
    } catch (err: any) {
      toast.error(err?.message || "Error saving resolution.");
    } finally {
      setIsResolving(false);
    }
  }

  // Filter reviews
  const filteredReviews = reviews.filter((r) => {
    const matchesSearch =
      r.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.assessmentTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.id.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === "ALL") return true;
    if (statusFilter === "APPEALS") {
      return (
        r.cooldown?.appeal?.status === "SUBMITTED" ||
        r.proctoring?.appeal?.status === "SUBMITTED"
      );
    }
    return r.proctoring?.integrityStatus === statusFilter;
  });

  // Calculate summary metrics
  const totalCount = reviews.length;
  const pendingReviewCount = reviews.filter(
    (r) => r.proctoring?.integrityStatus === "FLAGGED_FOR_REVIEW"
  ).length;
  const violationCount = reviews.filter(
    (r) => r.proctoring?.integrityStatus === "VIOLATION_CONFIRMED"
  ).length;
  const appealCount = reviews.filter(
    (r) =>
      r.cooldown?.appeal?.status === "SUBMITTED" ||
      r.proctoring?.appeal?.status === "SUBMITTED"
  ).length;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Assessment Proctoring &amp; Anti-Cheating Console
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Audit proctored certificate evaluations, investigate browser focus anomalies, inspect event timelines, monitor question bank inventory, and adjudicate candidate cooldown appeals.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchReviews}
          disabled={loading}
          className="self-start sm:self-auto"
        >
          <RotateCcw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Console
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card p-5 bg-white border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Total Proctored Attempts</span>
          <p className="text-2xl font-bold text-gray-900 mt-1">{totalCount}</p>
          <span className="text-[11px] text-gray-400">Verified Certificate Mode</span>
        </div>

        <div className="card p-5 bg-white border border-amber-200 shadow-xs">
          <span className="text-xs font-semibold text-amber-700">Flagged For Review</span>
          <p className="text-2xl font-bold text-amber-600 mt-1">{pendingReviewCount}</p>
          <span className="text-[11px] text-amber-600/80">Require Admin Adjudication</span>
        </div>

        <div className="card p-5 bg-white border border-red-200 shadow-xs">
          <span className="text-xs font-semibold text-red-700">Violations &amp; Cooldowns</span>
          <p className="text-2xl font-bold text-red-600 mt-1">{violationCount}</p>
          <span className="text-[11px] text-red-600/80">7-Day Restriction Active</span>
        </div>

        <div className="card p-5 bg-white border border-blue-200 shadow-xs">
          <span className="text-xs font-semibold text-blue-700">Pending Appeals</span>
          <p className="text-2xl font-bold text-blue-600 mt-1">{appealCount}</p>
          <span className="text-[11px] text-blue-600/80">Candidate Explanations</span>
        </div>
      </div>

      {/* Database-Backed Question Bank Inventory Section */}
      <div className="card p-6 bg-white border border-gray-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-50 text-[#1B3A6B] flex items-center justify-center">
              <Database className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Question Bank Inventory (Database-Backed Telemetry)
              </h2>
              <p className="text-[11px] text-gray-500">
                Live query against `assessment_questions` table in Supabase. Each 30-MCQ exam randomly samples from its respective 500-question pool.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200">
              {totalBankQuestions} Total Validated Questions in Supabase
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {bankInventory.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/60 flex flex-col justify-between space-y-2"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                  {item.skillSlug}
                </span>
                <h3 className="font-bold text-xs text-gray-900 leading-snug line-clamp-2">
                  {item.title}
                </h3>
              </div>

              <div className="space-y-1 text-[11px] pt-2 border-t border-gray-200 text-gray-600">
                <div className="flex justify-between">
                  <span>Bank Pool:</span>
                  <strong className="text-blue-700 font-mono">{item.bankQuestionCount} MCQs</strong>
                </div>
                <div className="flex justify-between">
                  <span>Exam Sample:</span>
                  <strong>{item.examQuestionCount} MCQs</strong>
                </div>
                <div className="flex justify-between">
                  <span>Duration:</span>
                  <span>{item.durationMinutes}m (Pass: {item.passingScore}%)</span>
                </div>
              </div>

              <div className="pt-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-200 w-full justify-center">
                  <CheckCircle2 className="h-3 w-3" /> Fully Provisioned (500)
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="card p-4 bg-white border border-gray-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search candidate name, assessment title, attempt ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-[#1B3A6B]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs text-gray-500 font-medium shrink-0">Filter:</span>
          {["ALL", "FLAGGED_FOR_REVIEW", "VIOLATION_CONFIRMED", "CLEARED", "APPEALS"].map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 text-xs rounded-md font-semibold transition-colors shrink-0 ${
                  statusFilter === status
                    ? "bg-[#0D1B3E] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {status === "ALL"
                  ? "All"
                  : status === "FLAGGED_FOR_REVIEW"
                  ? "Flagged"
                  : status === "VIOLATION_CONFIRMED"
                  ? "Violations"
                  : status === "CLEARED"
                  ? "Cleared"
                  : "Appeals"}
              </button>
            )
          )}
        </div>
      </div>

      {/* Reviews Table */}
      <div className="card bg-white border border-gray-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#1B3A6B] mb-2" />
            Loading proctored assessment attempts...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-2">
            <ShieldCheck className="h-8 w-8 mx-auto text-green-600" />
            <p className="font-semibold text-gray-700">No matching proctored attempts found.</p>
            <p className="text-gray-400">
              When candidates take proctored certificate assessments, their telemetry logs appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Assessment</th>
                  <th className="px-4 py-3">Score &amp; Status</th>
                  <th className="px-4 py-3">Integrity Verdict</th>
                  <th className="px-4 py-3">Signals Detected</th>
                  <th className="px-4 py-3">Cooldown / Appeal</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredReviews.map((r) => {
                  const pData: AttemptProctoringData = r.proctoring;
                  const metrics: IntegrityMetrics = pData?.metrics || {
                    fullscreenExits: 0,
                    focusLostCount: 0,
                    totalDurationAwaySeconds: 0,
                    clipboardAttempts: 0,
                    screenshotSignals: 0,
                  };

                  const appealSubmitted =
                    r.cooldown?.appeal?.status === "SUBMITTED" ||
                    pData?.appeal?.status === "SUBMITTED";

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-gray-50/80 transition-colors"
                    >
                      {/* Candidate */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-600 text-xs">
                            {r.candidateName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-gray-900 block">
                              {r.candidateName}
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                              {r.id.substring(0, 8)}...
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Assessment */}
                      <td className="px-4 py-3">
                        <span className="font-semibold text-gray-800 block">
                          {r.assessmentTitle}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(r.submittedAt || r.startedAt).toLocaleString()}
                        </span>
                      </td>

                      {/* Score */}
                      <td className="px-4 py-3">
                        <span className="font-extrabold text-gray-900 block">
                          {r.score}%
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            r.passed ? "text-green-600" : "text-gray-500"
                          }`}
                        >
                          {r.passed ? "Passed Threshold" : "Below Passing"}
                        </span>
                      </td>

                      {/* Integrity Verdict */}
                      <td className="px-4 py-3">
                        {pData?.integrityStatus === "CLEARED" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">
                            <CheckCircle2 className="h-3 w-3 text-green-600" /> CLEARED
                          </span>
                        ) : pData?.integrityStatus === "FLAGGED_FOR_REVIEW" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertTriangle className="h-3 w-3 text-amber-600" /> FLAGGED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                            <ShieldAlert className="h-3 w-3 text-red-600" /> VIOLATION
                          </span>
                        )}
                      </td>

                      {/* Signals */}
                      <td className="px-4 py-3 font-mono text-[11px] text-gray-600 space-y-0.5">
                        <div>Exits: <strong>{metrics.fullscreenExits}</strong></div>
                        <div>Away: <strong>{metrics.totalDurationAwaySeconds}s</strong></div>
                        {metrics.clipboardAttempts > 0 && (
                          <div className="text-red-600">
                            Clipboard: <strong>{metrics.clipboardAttempts}</strong>
                          </div>
                        )}
                      </td>

                      {/* Cooldown / Appeal */}
                      <td className="px-4 py-3">
                        {r.cooldown && r.cooldown.status === "active" ? (
                          <div className="space-y-1">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">
                              7-Day Cooldown
                            </span>
                            {appealSubmitted && (
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 block">
                                📩 Appeal Pending
                              </span>
                            )}
                          </div>
                        ) : r.cooldown && r.cooldown.status === "lifted" ? (
                          <span className="text-[10px] font-semibold text-gray-500">
                            Cooldown Lifted
                          </span>
                        ) : (
                          <span className="text-[10px] text-gray-400">None</span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedReview(r);
                            setAdminNotes("");
                          }}
                        >
                          Inspect Timeline <ChevronRight className="h-3.5 w-3.5 ml-1" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspector / Resolution Modal */}
      {selectedReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="card p-6 bg-white border border-gray-200 shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col justify-between space-y-5 animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-gray-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-gray-900">
                    Proctoring Audit: {selectedReview.candidateName}
                  </h2>
                  <span className="text-xs font-mono text-gray-400">
                    (Attempt #{selectedReview.id.substring(0, 8)})
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Assessment: <strong>{selectedReview.assessmentTitle}</strong> • Score:{" "}
                  <strong>{selectedReview.score}%</strong> (
                  {selectedReview.passed ? "Passed" : "Failed"})
                </p>
              </div>

              <button
                onClick={() => setSelectedReview(null)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div className="overflow-y-auto space-y-5 pr-1 flex-1 text-xs">
              {/* Telemetry Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="text-gray-500 block">Fullscreen Exits</span>
                  <span className="text-base font-bold text-gray-900">
                    {selectedReview.proctoring?.metrics?.fullscreenExits ?? 0}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="text-gray-500 block">Total Time Away</span>
                  <span className="text-base font-bold text-gray-900">
                    {selectedReview.proctoring?.metrics?.totalDurationAwaySeconds ?? 0}s
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="text-gray-500 block">Clipboard Attempts</span>
                  <span className="text-base font-bold text-gray-900">
                    {selectedReview.proctoring?.metrics?.clipboardAttempts ?? 0}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                  <span className="text-gray-500 block">Screenshot Signals</span>
                  <span className="text-base font-bold text-gray-900">
                    {selectedReview.proctoring?.metrics?.screenshotSignals ?? 0}
                  </span>
                </div>
              </div>

              {/* Appeal Details (if submitted) */}
              {(selectedReview.cooldown?.appeal?.status === "SUBMITTED" ||
                selectedReview.proctoring?.appeal?.status === "SUBMITTED") && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
                  <div className="flex items-center gap-2 text-blue-900 font-bold">
                    <MessageSquare className="h-4 w-4" />
                    <span>Candidate Appeal Statement</span>
                  </div>
                  <p className="text-gray-700 italic bg-white p-3 rounded-lg border border-blue-100 leading-relaxed">
                    &ldquo;
                    {selectedReview.cooldown?.appeal?.reason ||
                      selectedReview.proctoring?.appeal?.reason ||
                      "Candidate submitted an appeal without additional text."}
                    &rdquo;
                  </p>
                  <span className="text-[10px] text-blue-600 block">
                    Submitted on:{" "}
                    {new Date(
                      selectedReview.cooldown?.appeal?.submittedAt ||
                        selectedReview.proctoring?.appeal?.submittedAt ||
                        Date.now()
                    ).toLocaleString()}
                  </span>
                </div>
              )}

              {/* Chronological Event Timeline */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-800 uppercase tracking-wider text-[11px]">
                    Chronological Integrity Event Timeline
                  </span>
                  <span className="text-gray-400 text-[11px]">
                    {selectedReview.proctoring?.events?.length || 0} recorded events
                  </span>
                </div>

                <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100 max-h-56 overflow-y-auto">
                  {selectedReview.proctoring?.events &&
                  selectedReview.proctoring.events.length > 0 ? (
                    selectedReview.proctoring.events.map((ev: IntegrityEvent, idx: number) => {
                      return (
                        <div
                          key={ev.id || idx}
                          className="p-3 flex items-start justify-between gap-3 bg-white"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  ev.severity === "HIGH"
                                    ? "bg-red-100 text-red-700"
                                    : ev.severity === "MEDIUM"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {ev.severity}
                              </span>
                              <span className="font-semibold text-gray-900 font-mono">
                                {ev.type}
                              </span>
                              {ev.durationSeconds && (
                                <span className="text-gray-400 font-medium">
                                  ({ev.durationSeconds}s)
                                </span>
                              )}
                            </div>
                            <p className="text-gray-600 leading-normal">{ev.detail}</p>
                          </div>
                          <span className="text-[10px] text-gray-400 shrink-0 font-mono">
                            {new Date(ev.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-4 text-center text-gray-400 text-xs">
                      Zero integrity flags or warnings recorded during this session.
                    </div>
                  )}
                </div>
              </div>

              {/* Review Notes Input */}
              <div>
                <label className="block font-semibold text-gray-800 mb-1">
                  Administrator Audit Notes
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record your justification for clearing false positive, confirming breach, or lifting cooldown..."
                  className="w-full p-2.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-[#1B3A6B]"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedReview(null)}
                disabled={isResolving}
              >
                Close Inspector
              </Button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleResolve("LIFT_COOLDOWN")}
                  disabled={isResolving}
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Lift Cooldown Only
                </Button>

                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleResolve("VIOLATION_CONFIRMED")}
                  disabled={isResolving}
                >
                  Confirm Violation
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleResolve("CLEARED")}
                  disabled={isResolving}
                >
                  {isResolving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Dismiss False Positive & Issue Certificate"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
