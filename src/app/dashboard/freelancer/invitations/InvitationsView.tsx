"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Mail,
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  MapPin,
  DollarSign,
  ArrowRight,
  Loader2,
  MessageSquare,
  Calendar,
  Video,
  X,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { respondToInvitation, scheduleInterview } from "@/app/actions/freelancer";
import { TimezoneSelect } from "@/components/ui/TimezoneSelect";

interface InvitationsViewProps {
  initialInvitations: any[];
}

export default function InvitationsView({ initialInvitations }: InvitationsViewProps) {
  const [invitations, setInvitations] = useState(initialInvitations);
  const [filter, setFilter] = useState<"all" | "pending" | "accepted" | "declined">("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Schedule Interview Modal State
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [selectedInv, setSelectedInv] = useState<any | null>(null);
  const [scheduledDatetime, setScheduledDatetime] = useState("");
  const [timezone, setTimezone] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      return "UTC";
    }
  });
  const [interviewNotes, setInterviewNotes] = useState("");
  const [isScheduling, setIsScheduling] = useState(false);

  const filtered = invitations.filter((inv) => {
    if (filter === "all") return true;
    return inv.status === filter;
  });

  function openScheduleModal(inv: any) {
    setSelectedInv(inv);
    // Default to tomorrow 10:00 AM local
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    const localIso = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setScheduledDatetime(localIso);
    setInterviewNotes("Technical discussion, project requirements, milestone planning, and deliverables alignment.");
    setScheduleModalOpen(true);
  }

  async function handleConfirmSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInv) return;
    if (!scheduledDatetime) {
      toast.error("Please select a valid date and time for the interview.");
      return;
    }

    setIsScheduling(true);
    try {
      const res = await scheduleInterview(
        selectedInv.id,
        new Date(scheduledDatetime).toISOString(),
        timezone,
        interviewNotes
      );

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Interview scheduled! Meeting agenda posted to client conversation thread.");
        setInvitations((prev) =>
          prev.map((i) =>
            i.id === selectedInv.id
              ? {
                  ...i,
                  status: "accepted",
                  message: `${i.message || ""}\n\n[Scheduled Interview: ${new Date(
                    scheduledDatetime
                  ).toLocaleString()} (${timezone})]`.trim(),
                }
              : i
          )
        );
        setScheduleModalOpen(false);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to schedule interview.");
    } finally {
      setIsScheduling(false);
    }
  }

  async function handleResponse(invitationId: string, action: "accepted" | "declined") {
    setActionLoading(invitationId);
    try {
      const res = await respondToInvitation(invitationId, action);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          action === "accepted"
            ? "Invitation accepted! Conversation thread initiated with client."
            : "Invitation declined."
        );
        setInvitations((prev) =>
          prev.map((i) => (i.id === invitationId ? { ...i, status: action, responded_at: new Date().toISOString() } : i))
        );
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update invitation.");
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1915]">Client Invitations</h1>
          <p className="text-sm text-[#7A7670]">
            Review direct job invitations and interview requests received from enterprise clients.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex bg-[#F8F7F4] p-1 rounded-xl border border-[#E5E3DC] self-start sm:self-auto">
          {(["all", "pending", "accepted", "declined"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filter === tab
                  ? "bg-white text-[#1A1915] shadow-xs"
                  : "text-[#7A7670] hover:text-[#1A1915]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Invitations List */}
      {filtered.length === 0 ? (
        <div className="card p-12 text-center bg-white border border-[#E5E3DC] space-y-4">
          <div className="h-12 w-12 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto">
            <Mail className="h-6 w-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-[#1A1915]">No invitations found</h3>
            <p className="text-xs text-[#7A7670]">
              {filter === "all"
                ? "When clients discover your verified profile and invite you to interview or submit bids, they will appear here."
                : `You currently have no ${filter} invitations.`}
            </p>
          </div>
          <Link href="/browse-projects">
            <Button variant="secondary" size="sm">
              Explore Active Marketplace Projects
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inv) => {
            const project = inv.projects || {};
            const client = inv.client || {};
            const isPending = inv.status === "pending";

            return (
              <div
                key={inv.id}
                className="card p-6 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B]/30 transition-all shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg text-[#1A1915] hover:text-[#1B3A6B]">
                        {project.title || "Project Invitation"}
                      </span>
                      <Badge
                        variant={
                          inv.status === "accepted"
                            ? "green"
                            : inv.status === "declined"
                            ? "outline"
                            : "blue"
                        }
                        size="sm"
                      >
                        {inv.status}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A7670]">
                      <span className="flex items-center gap-1 font-semibold text-gray-800">
                        <Building2 className="h-3.5 w-3.5 text-[#1B3A6B]" />
                        {client.company_name || client.full_name || "Enterprise Client"}
                      </span>
                      {client.country && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {client.country}
                          </span>
                        </>
                      )}
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-3.5 w-3.5 text-emerald-700" />
                        Budget: ${project.budget_min || 0} – ${project.budget_max || 0} {project.currency || "USD"}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Invited {new Date(inv.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isPending && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={actionLoading === inv.id}
                          onClick={() => handleResponse(inv.id, "accepted")}
                          className="bg-emerald-700 hover:bg-emerald-800 text-white"
                        >
                          {actionLoading === inv.id ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                          ) : (
                            <CheckCircle className="h-4 w-4 mr-1.5" />
                          )}
                          Accept &amp; Connect
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openScheduleModal(inv)}
                          className="border-blue-200 text-[#1B3A6B] hover:bg-blue-50"
                        >
                          <Calendar className="h-4 w-4 mr-1.5" />
                          Schedule Interview
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={actionLoading === inv.id}
                          onClick={() => handleResponse(inv.id, "declined")}
                          className="text-red-700 hover:bg-red-50 hover:border-red-200"
                        >
                          <XCircle className="h-4 w-4 mr-1.5" />
                          Decline
                        </Button>
                      </>
                    )}

                    {inv.status === "accepted" && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openScheduleModal(inv)}
                          className="border-blue-200 text-[#1B3A6B] hover:bg-blue-50"
                        >
                          <Calendar className="h-4 w-4 mr-1.5" />
                          {inv.message?.includes("[Scheduled Interview:")
                            ? "Reschedule Call"
                            : "Schedule Interview"}
                        </Button>
                        <Link href="/dashboard/freelancer/messages">
                          <Button variant="secondary" size="sm">
                            <MessageSquare className="h-4 w-4 mr-1.5 text-[#1B3A6B]" />
                            Open Chat
                          </Button>
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                {/* Scheduled Interview Banner */}
                {inv.message?.includes("[Scheduled Interview:") && (
                  <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-blue-100 rounded-lg text-blue-800 shrink-0">
                        <Video className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="font-bold text-blue-900 block">
                          Confirmed Technical Interview
                        </span>
                        <p className="text-[11px] text-blue-800">
                          {inv.message.split("[Scheduled Interview:")[1]?.split("]")[0] || "Scheduled with Client"}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 bg-blue-200/60 rounded text-blue-900 self-start sm:self-auto">
                      Video Provider: Pending Configuration
                    </span>
                  </div>
                )}

                {/* Invitation Note / Message */}
                {inv.message && (
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-[#4A4740] space-y-1">
                    <span className="font-semibold text-gray-900 block">Client Message:</span>
                    <p className="whitespace-pre-line leading-relaxed">
                      {inv.message.replace(/\[Scheduled Interview:[^\]]+\]/g, "").trim() || "No additional message."}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Interview Modal */}
      {scheduleModalOpen && selectedInv && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-gray-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-[#1B3A6B] rounded-lg">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900">
                    Schedule Technical Interview
                  </h3>
                  <p className="text-xs text-gray-500">
                    Project: {selectedInv.projects?.title || "Contract Scope"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isScheduling && setScheduleModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                disabled={isScheduling}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSchedule} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Proposed Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledDatetime}
                    onChange={(e) => setScheduledDatetime(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-semibold"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Timezone *
                  </label>
                  <TimezoneSelect
                    value={timezone}
                    onChange={(newTz) => setTimezone(newTz)}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Interview Agenda &amp; Discussion Topics
                </label>
                <textarea
                  rows={3}
                  value={interviewNotes}
                  onChange={(e) => setInterviewNotes(e.target.value)}
                  placeholder="e.g. Architecture walkthrough, tech stack alignment, deliverable deadlines, milestone checkpoints..."
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                />
              </div>

              <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900 leading-relaxed space-y-1">
                <span className="font-bold block">Integration Notice:</span>
                <p>
                  External WebRTC/telephony provider integration (Daily.co / Zoom SDK) is{" "}
                  <strong>PENDING CONFIGURATION</strong>. This appointment will be officially confirmed in your WEYVORA database and posted with calendar details directly into the client conversation thread.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setScheduleModalOpen(false)}
                  disabled={isScheduling}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isScheduling}
                  className="bg-[#1B3A6B] hover:bg-[#152e55] text-white"
                >
                  {isScheduling ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Scheduling...
                    </>
                  ) : (
                    "Confirm & Notify Client"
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

