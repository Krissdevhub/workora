"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  DollarSign,
  ShieldCheck,
  Send,
  Upload,
  ExternalLink,
  MessageSquare,
  AlertTriangle,
  X,
  Loader2,
  ChevronLeft,
  Play,
  Square,
  RotateCcw,
  History,
  Calendar,
  Plus,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import {
  submitMilestoneDeliverable,
  raiseContractDispute,
  logWorkSession,
  getContractTimeLogs,
} from "@/app/actions/freelancer";

interface FreelancerContractViewProps {
  contract: any;
}

export function FreelancerContractView({ contract }: FreelancerContractViewProps) {
  const router = useRouter();

  // Submission Modal State
  const [submissionModalOpen, setSubmissionModalOpen] = React.useState(false);
  const [selectedMilestone, setSelectedMilestone] = React.useState<any>(null);
  const [deliverables, setDeliverables] = React.useState("");
  const [submissionNotes, setSubmissionNotes] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Dispute Modal State
  const [disputeModalOpen, setDisputeModalOpen] = React.useState(false);
  const [disputeReason, setDisputeReason] = React.useState("Scope Disagreement");
  const [disputeDescription, setDisputeDescription] = React.useState("");
  const [isDisputing, setIsDisputing] = React.useState(false);

  // Active View Tab
  const [activeTab, setActiveTab] = React.useState<"milestones" | "timetracker">("milestones");

  // Time Tracker State
  const [timeLogs, setTimeLogs] = React.useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = React.useState(false);
  const [totalTrackedHours, setTotalTrackedHours] = React.useState(0);

  // Live Timer
  const [isTimerRunning, setIsTimerRunning] = React.useState(false);
  const [secondsElapsed, setSecondsElapsed] = React.useState(0);
  const [timerMilestoneId, setTimerMilestoneId] = React.useState("");
  const [timerNotes, setTimerNotes] = React.useState("");
  const [isSavingTimerLog, setIsSavingTimerLog] = React.useState(false);

  // Manual Log Entry
  const [manualHours, setManualHours] = React.useState("");
  const [manualMinutes, setManualMinutes] = React.useState("");
  const [manualMilestoneId, setManualMilestoneId] = React.useState("");
  const [manualNotes, setManualNotes] = React.useState("");
  const [isSavingManualLog, setIsSavingManualLog] = React.useState(false);

  const loadTimeLogs = React.useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await getContractTimeLogs(contract.id);
      if (res?.logs) {
        setTimeLogs(res.logs);
        setTotalTrackedHours(res.totalHours || 0);
      }
    } catch (err) {
      console.error("Failed to fetch contract time logs:", err);
    } finally {
      setLoadingLogs(false);
    }
  }, [contract.id]);

  React.useEffect(() => {
    loadTimeLogs();
  }, [loadTimeLogs]);

  // Live Stopwatch Interval
  React.useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    } else if (!isTimerRunning && secondsElapsed !== 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, secondsElapsed]);

  function formatTime(totalSeconds: number) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  async function handleStopAndSaveTimer() {
    if (secondsElapsed < 60) {
      toast.error("Please track at least 1 minute of work before logging.");
      return;
    }
    if (!timerNotes.trim()) {
      toast.error("Please enter a brief description of the work performed.");
      return;
    }

    setIsSavingTimerLog(true);
    try {
      const minutes = Math.max(1, Math.round(secondsElapsed / 60));
      const res = await logWorkSession({
        contractId: contract.id,
        milestoneId: timerMilestoneId || null,
        durationMinutes: minutes,
        description: timerNotes.trim(),
        isManual: false,
      });

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Logged ${minutes} minutes of work successfully!`);
        setIsTimerRunning(false);
        setSecondsElapsed(0);
        setTimerNotes("");
        await loadTimeLogs();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to log timer session.");
    } finally {
      setIsSavingTimerLog(false);
    }
  }

  async function handleSaveManualTime(e: React.FormEvent) {
    e.preventDefault();
    const hrs = Number(manualHours) || 0;
    const mins = Number(manualMinutes) || 0;
    const totalMin = hrs * 60 + mins;

    if (totalMin <= 0) {
      toast.error("Please enter a valid duration greater than zero.");
      return;
    }
    if (!manualNotes.trim()) {
      toast.error("Please provide a description of the work performed.");
      return;
    }

    setIsSavingManualLog(true);
    try {
      const res = await logWorkSession({
        contractId: contract.id,
        milestoneId: manualMilestoneId || null,
        durationMinutes: totalMin,
        description: manualNotes.trim(),
        isManual: true,
      });

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Logged ${hrs}h ${mins}m to contract timesheet!`);
        setManualHours("");
        setManualMinutes("");
        setManualNotes("");
        setManualMilestoneId("");
        await loadTimeLogs();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to log manual time.");
    } finally {
      setIsSavingManualLog(false);
    }
  }

  const client = contract.client || {};
  const project = contract.project || {};
  const milestones = contract.milestones || [];

  const totalAmount = Number(contract.total_amount || 0);
  const freelancerAmount = Number(contract.freelancer_amount || totalAmount * 0.95);
  const platformFee = totalAmount * 0.05;
  const currency = contract.currency || "USD";

  function openSubmissionModal(m: any) {
    setSelectedMilestone(m);
    setDeliverables(m.deliverables || "");
    setSubmissionNotes(m.submission_notes || "");
    setSubmissionModalOpen(true);
  }

  async function handleSubmitWork(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMilestone) return;

    if (!deliverables.trim()) {
      toast.error("Please provide deliverable links or submission text.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitMilestoneDeliverable(
        selectedMilestone.id,
        deliverables,
        submissionNotes
      );
      if (res.error) {
        toast.error(res.error);
        setIsSubmitting(false);
        return;
      }
      toast.success("Deliverable submitted! Client notified for review & approval.");
      setSubmissionModalOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit deliverable.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRaiseDispute(e: React.FormEvent) {
    e.preventDefault();
    if (disputeDescription.trim().length < 20) {
      toast.error("Please explain your dispute clearly (at least 20 characters).");
      return;
    }

    setIsDisputing(true);
    try {
      const res = await raiseContractDispute(
        contract.id,
        disputeReason,
        disputeDescription
      );
      if (res.error) {
        toast.error(res.error);
        setIsDisputing(false);
        return;
      }
      toast.success("Dispute filed. WEYVORA Mediation team notified.");
      setDisputeModalOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to raise dispute.");
    } finally {
      setIsDisputing(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/freelancer/contracts"
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
        >
          <ChevronLeft className="h-4 w-4" /> Back to My Contracts
        </Link>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/freelancer/messages">
            <Button variant="secondary" size="sm">
              <MessageSquare className="h-3.5 w-3.5 mr-1.5" /> Message Client
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDisputeModalOpen(true)}
            className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <AlertTriangle className="h-3.5 w-3.5 mr-1" /> Raise Dispute
          </Button>
        </div>
      </div>

      {/* Contract Header Card */}
      <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge
                variant={
                  contract.status === "active" || contract.status === "in_progress"
                    ? "green"
                    : contract.status === "completed"
                    ? "blue"
                    : "neutral"
                }
                size="sm"
                className="capitalize"
              >
                {contract.status?.replace("_", " ")}
              </Badge>
              <span className="text-xs font-semibold text-gray-500 font-mono">
                #{contract.id.slice(0, 8)}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1915]">
              {contract.title}
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Project:{" "}
              <span className="font-semibold text-gray-800">
                {project.title || "Marketplace Contract"}
              </span>
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="text-xs text-gray-400 block">Total Contract Value</span>
            <span className="text-2xl font-black text-gray-900">
              ${totalAmount.toLocaleString()} {currency}
            </span>
            <span className="text-xs text-green-700 font-semibold block mt-0.5">
              Net 95% Take-Home: ${freelancerAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Client & Terms Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 text-xs">
          <div>
            <span className="text-gray-400 block mb-1">Contract Client</span>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#1B3A6B]" />
              <span className="font-bold text-gray-900">
                {client.company_name || client.full_name || "Enterprise Client"}
              </span>
            </div>
            <span className="text-[11px] text-gray-500 block mt-0.5">
              Location: {client.country || "Global"}
            </span>
          </div>

          <div>
            <span className="text-gray-400 block mb-1">Payment Protection</span>
            <div className="flex items-center gap-1.5 text-green-700 font-bold">
              <ShieldCheck className="h-4 w-4" />
              <span>Milestone Escrow Vault</span>
            </div>
            <span className="text-[11px] text-gray-500 block mt-0.5">
              Funds pre-deposited by client before work begins
            </span>
          </div>

          <div>
            <span className="text-gray-400 block mb-1">Platform Commission</span>
            <span className="font-bold text-gray-900 block">
              5.0% (${platformFee.toFixed(2)} USD)
            </span>
            <span className="text-[11px] text-gray-500 block mt-0.5">
              Industry lowest take-rate guaranteed
            </span>
          </div>

          <div>
            <span className="text-gray-400 block mb-1">Tracked Time</span>
            <div className="flex items-center gap-1.5 text-gray-900 font-bold">
              <Clock className="h-4 w-4 text-[#1B3A6B]" />
              <span>{totalTrackedHours.toFixed(2)} hrs</span>
            </div>
            <span className="text-[11px] text-gray-500 block mt-0.5">
              {timeLogs.length} verified work sessions logged
            </span>
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-[#E5E3DC] gap-6">
        <button
          type="button"
          onClick={() => setActiveTab("milestones")}
          className={`pb-3 text-sm font-bold transition-all relative ${
            activeTab === "milestones"
              ? "text-[#1B3A6B] border-b-2 border-[#1B3A6B]"
              : "text-[#7A7670] hover:text-[#1A1915]"
          }`}
        >
          Milestones &amp; Deliverables ({milestones.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("timetracker")}
          className={`pb-3 text-sm font-bold transition-all flex items-center gap-2 relative ${
            activeTab === "timetracker"
              ? "text-[#1B3A6B] border-b-2 border-[#1B3A6B]"
              : "text-[#7A7670] hover:text-[#1A1915]"
          }`}
        >
          <Timer className="h-4 w-4" /> Time Tracker &amp; Work Diary
          {timeLogs.length > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-800 rounded-full font-bold">
              {totalTrackedHours.toFixed(1)}h
            </span>
          )}
        </button>
      </div>

      {/* Milestones Section */}
      {activeTab === "milestones" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Contract Milestones &amp; Deliverables
              </h2>
              <p className="text-xs text-gray-500">
                Submit work per milestone. Clients must review and approve before escrow is released to your ledger.
              </p>
            </div>
          </div>

          <div className="space-y-4">
          {milestones.map((milestone: any, idx: number) => {
            const isFunded = milestone.status === "funded" || milestone.status === "in_progress";
            const isSubmitted = milestone.status === "submitted";
            const isApproved = milestone.status === "approved";
            const isRevision = milestone.status === "revision_requested";

            const milestoneAmount = Number(milestone.amount || 0);
            const milestoneNet = milestoneAmount * 0.95;

            return (
              <div
                key={milestone.id}
                className="card p-6 bg-white border border-[#E5E3DC] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-2 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-full bg-blue-50 text-blue-800 text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <Badge
                      variant={
                        isApproved
                          ? "green"
                          : isSubmitted
                          ? "blue"
                          : isRevision
                          ? "red"
                          : isFunded
                          ? "green"
                          : "neutral"
                      }
                      size="sm"
                      className="capitalize"
                    >
                      {milestone.status?.replace("_", " ")}
                    </Badge>
                    {milestone.due_date && (
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Due{" "}
                        {new Date(milestone.due_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-gray-900">
                    {milestone.title}
                  </h3>

                  {milestone.description && (
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {milestone.description}
                    </p>
                  )}

                  {/* If revision requested, show client notes */}
                  {isRevision && milestone.submission_notes && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                      <span className="font-bold block">Client Revision Feedback:</span>
                      <p>{milestone.submission_notes}</p>
                    </div>
                  )}

                  {/* If already submitted, show deliverables */}
                  {milestone.deliverables && (
                    <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-xs space-y-1">
                      <span className="font-semibold text-gray-800 block">
                        Submitted Deliverable:
                      </span>
                      <p className="font-mono text-blue-700 break-all">
                        {milestone.deliverables}
                      </p>
                    </div>
                  )}
                </div>

                <div className="md:text-right shrink-0 flex flex-col md:items-end justify-between border-t md:border-t-0 pt-4 md:pt-0 border-gray-100 gap-3">
                  <div>
                    <span className="text-xs text-gray-400 block">Milestone Amount</span>
                    <span className="text-lg font-bold text-gray-900">
                      ${milestoneAmount.toLocaleString()} {currency}
                    </span>
                    <span className="text-[11px] text-green-700 block font-semibold">
                      Net: ${milestoneNet.toFixed(2)} USD
                    </span>
                  </div>

                  <div>
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700 bg-green-50 px-3 py-1.5 rounded-lg border border-green-200">
                        <CheckCircle2 className="h-4 w-4" /> Paid &amp; Settled
                      </span>
                    ) : isSubmitted ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openSubmissionModal(milestone)}
                      >
                        Update Deliverable
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openSubmissionModal(milestone)}
                        className="bg-green-700 hover:bg-green-800 text-white"
                      >
                        <Send className="h-3.5 w-3.5 mr-1.5" />
                        {isRevision ? "Resubmit Work" : "Submit Work for Review"}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* Time Tracker & Work Diary Section */}
      {activeTab === "timetracker" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Time Tracking &amp; Work Diary
              </h2>
              <p className="text-xs text-gray-500">
                Track live work sessions or log manual timesheet entries. All entries are cryptographically recorded in the contract ledger.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="blue" size="sm">
                Total Logged: {totalTrackedHours.toFixed(2)} Hours
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Live Stopwatch Card */}
            <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-lg ${isTimerRunning ? "bg-red-50 text-red-600 animate-pulse" : "bg-blue-50 text-[#1B3A6B]"}`}>
                    <Timer className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Live Work Timer</h3>
                    <p className="text-[11px] text-gray-500">Precision second-by-second activity recorder</p>
                  </div>
                </div>
                {isTimerRunning && (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                    Recording
                  </span>
                )}
              </div>

              {/* Monospace Clock Display */}
              <div className="py-4 text-center bg-gray-50 rounded-xl border border-gray-200">
                <div className="font-mono text-4xl font-extrabold text-gray-900 tracking-wider">
                  {formatTime(secondsElapsed)}
                </div>
                <p className="text-[11px] text-gray-400 mt-1">HH:MM:SS</p>
              </div>

              {/* Milestone & Description */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Associate with Milestone (Optional)
                  </label>
                  <select
                    value={timerMilestoneId}
                    onChange={(e) => setTimerMilestoneId(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    disabled={isTimerRunning}
                  >
                    <option value="">General Contract Work</option>
                    {milestones.map((m: any, i: number) => (
                      <option key={m.id} value={m.id}>
                        Milestone {i + 1}: {m.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Work Summary / Activity Notes {isTimerRunning && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="text"
                    value={timerNotes}
                    onChange={(e) => setTimerNotes(e.target.value)}
                    placeholder="e.g. Refactored API authentication middleware & unit tests"
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Timer Controls */}
              <div className="flex items-center gap-2 pt-2">
                {!isTimerRunning ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setIsTimerRunning(true)}
                    className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    <Play className="h-4 w-4 mr-1.5" /> Start Timer
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isSavingTimerLog}
                    onClick={handleStopAndSaveTimer}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  >
                    {isSavingTimerLog ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                    ) : (
                      <Square className="h-4 w-4 mr-1.5" />
                    )}
                    Stop &amp; Save Log
                  </Button>
                )}

                {secondsElapsed > 0 && !isTimerRunning && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSecondsElapsed(0);
                      setTimerNotes("");
                    }}
                    className="text-gray-600"
                  >
                    <RotateCcw className="h-4 w-4 mr-1" /> Reset
                  </Button>
                )}
              </div>
            </div>

            {/* Manual Time Entry Card */}
            <form onSubmit={handleSaveManualTime} className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Manual Work Entry</h3>
                    <p className="text-[11px] text-gray-500">Record past work hours &amp; deliverables</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Hours *
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      placeholder="e.g. 2"
                      value={manualHours}
                      onChange={(e) => setManualHours(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-bold"
                      required={!manualMinutes}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      Minutes
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      placeholder="e.g. 30"
                      value={manualMinutes}
                      onChange={(e) => setManualMinutes(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Associate Milestone
                  </label>
                  <select
                    value={manualMilestoneId}
                    onChange={(e) => setManualMilestoneId(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                  >
                    <option value="">General Contract Scope</option>
                    {milestones.map((m: any, i: number) => (
                      <option key={m.id} value={m.id}>
                        Milestone {i + 1}: {m.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Work Diary Summary *
                  </label>
                  <textarea
                    rows={3}
                    value={manualNotes}
                    onChange={(e) => setManualNotes(e.target.value)}
                    placeholder="Describe tasks completed, code committed, design assets drafted..."
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSavingManualLog}
                  className="w-full bg-[#1B3A6B] hover:bg-[#152e55] text-white"
                >
                  {isSavingManualLog ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : (
                    <Plus className="h-4 w-4 mr-1.5" />
                  )}
                  Save Timesheet Entry
                </Button>
              </div>
            </form>
          </div>

          {/* Timesheet Log Table */}
          <div className="card bg-white border border-[#E5E3DC] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#1B3A6B]" />
                <h3 className="font-bold text-sm text-gray-900">Recorded Timesheet Logs</h3>
              </div>
              <span className="text-xs text-gray-500">
                {timeLogs.length} session{timeLogs.length === 1 ? "" : "s"}
              </span>
            </div>

            {loadingLogs ? (
              <div className="py-12 text-center space-y-2">
                <Loader2 className="h-5 w-5 text-blue-700 animate-spin mx-auto" />
                <p className="text-xs text-gray-500">Loading ledger time records...</p>
              </div>
            ) : timeLogs.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Clock className="h-8 w-8 text-gray-300 mx-auto" />
                <p className="text-xs font-semibold text-gray-700">No time logs recorded yet</p>
                <p className="text-[11px] text-gray-400 max-w-sm mx-auto">
                  Use the live stopwatch timer or manual entry form above to log verifiable work sessions on this contract.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50 border-b border-gray-100 text-gray-600 uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Date / Time</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Milestone</th>
                      <th className="py-3 px-4">Work Description</th>
                      <th className="py-3 px-4">Mode</th>
                      <th className="py-3 px-4 text-right">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-800">
                    {timeLogs.map((log: any) => {
                      const meta = log.metadata || {};
                      const durationMinutes = meta.duration_minutes || Math.round((Number(log.amount) || 0) * 60);
                      const hrs = Math.floor(durationMinutes / 60);
                      const mins = durationMinutes % 60;
                      const durationStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;

                      const matchedMilestone = milestones.find((m: any) => m.id === log.milestone_id);

                      return (
                        <tr key={log.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3 px-4 font-mono text-[11px] text-gray-600">
                            {new Date(log.created_at).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded text-[11px]">
                              {durationStr}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-700">
                            {matchedMilestone ? (
                              <span className="font-semibold text-blue-900">
                                {matchedMilestone.title}
                              </span>
                            ) : (
                              <span className="text-gray-400 italic">General Contract</span>
                            )}
                          </td>
                          <td className="py-3 px-4 max-w-xs text-gray-700 truncate" title={log.description}>
                            {log.description}
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              variant={meta.is_manual ? "neutral" : "blue"}
                              size="sm"
                              className="text-[10px]"
                            >
                              {meta.is_manual ? "Manual Entry" : "Live Timer"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[10px] text-gray-400">
                            #{log.reference_id || log.id.slice(0, 8)}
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
      )}

      {/* Deliverable Submission Modal */}
      {submissionModalOpen && selectedMilestone && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-gray-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-base text-gray-900">
                  Submit Deliverable for Milestone
                </h3>
                <p className="text-xs text-gray-500">
                  {selectedMilestone.title} (${Number(selectedMilestone.amount || 0).toLocaleString()} USD)
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && setSubmissionModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                disabled={isSubmitting}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitWork} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Deliverable Links / Repository URL / Output Files *
                </label>
                <textarea
                  rows={3}
                  value={deliverables}
                  onChange={(e) => setDeliverables(e.target.value)}
                  placeholder="e.g. GitHub PR #42, Figma link, Vercel preview URL, or shared Google Drive/Dropbox links..."
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Submission Notes for Client (Optional)
                </label>
                <textarea
                  rows={3}
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="Explain what was accomplished, verification steps, instructions to test..."
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                />
              </div>

              <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-[11px] text-blue-900 leading-relaxed">
                Submitting shifts this milestone to &ldquo;Under Review&rdquo;. The client will inspect your deliverable and either approve it (releasing funds to your ledger) or request specific revisions.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSubmissionModalOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-green-700 hover:bg-green-800 text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Submitting...
                    </>
                  ) : (
                    "Submit Deliverable"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="font-bold text-base text-gray-900">
                  Raise Contract Dispute
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !isDisputing && setDisputeModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                disabled={isDisputing}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRaiseDispute} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Dispute Category
                </label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                >
                  <option value="Scope Disagreement">Scope Disagreement / Scope Creep</option>
                  <option value="Unresponsive Client">Unresponsive Client / Delayed Review</option>
                  <option value="Payment Issue">Escrow / Payment Approval Issue</option>
                  <option value="Unfair Revision Requests">Unfair or Infinite Revision Demands</option>
                  <option value="Other">Other Breach of Terms</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Detailed Explanation (Min 20 characters) *
                </label>
                <textarea
                  rows={4}
                  value={disputeDescription}
                  onChange={(e) => setDisputeDescription(e.target.value)}
                  placeholder="Provide explicit facts, milestone details, timeline of events, and reason for mediation..."
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                  required
                />
              </div>

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
                Filing a dispute pauses milestone deadlines and notifies the WEYVORA Dispute Mediation team. Escrow funds remain locked until resolution.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setDisputeModalOpen(false)}
                  disabled={isDisputing}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isDisputing}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {isDisputing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Filing Dispute...
                    </>
                  ) : (
                    "Confirm & File Dispute"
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

