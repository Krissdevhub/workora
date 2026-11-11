"use client";

import { useState } from "react";
import { HelpCircle, Plus, Send, AlertTriangle, ShieldCheck, MessageSquare, Clock, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { createFreelancerSupportTicket, addTicketReply, submitUserReport } from "@/app/actions/freelancer";

interface SupportViewProps {
  initialTickets: any[];
}

export default function SupportView({ initialTickets }: SupportViewProps) {
  const [tickets, setTickets] = useState(initialTickets);
  const [activeTab, setActiveTab] = useState<"tickets" | "report">("tickets");
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);

  // New Ticket State
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("billing");
  const [ticketPriority, setTicketPriority] = useState("normal");
  const [ticketDescription, setTicketDescription] = useState("");
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // Reply State
  const [replyMessage, setReplyMessage] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  // Report Client / Job State
  const [reportType, setReportType] = useState<"user" | "project">("user");
  const [reportedId, setReportedId] = useState("");
  const [reportReason, setReportReason] = useState("payment_outside_platform");
  const [reportDescription, setReportDescription] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingTicket(true);
    try {
      const res = await createFreelancerSupportTicket(
        ticketSubject,
        ticketCategory,
        ticketPriority,
        ticketDescription
      );
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Support ticket ${res.ticket?.ticket_number} created successfully.`);
        setIsNewTicketModalOpen(false);
        setTicketSubject("");
        setTicketDescription("");
        window.location.reload();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to create support ticket.");
    } finally {
      setSubmittingTicket(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    setSubmittingReply(true);
    try {
      const res = await addTicketReply(selectedTicket.id, replyMessage.trim());
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Reply submitted to support team.");
        // Optimistically append
        const newMsg = {
          id: `msg-${Date.now()}`,
          sender_id: "me",
          message: replyMessage.trim(),
          created_at: new Date().toISOString(),
        };
        setSelectedTicket((prev: any) => ({
          ...prev,
          ticket_messages: [...(prev.ticket_messages || []), newMsg],
        }));
        setReplyMessage("");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to send message.");
    } finally {
      setSubmittingReply(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reportedId.trim()) {
      toast.error("Please enter the user ID or project ID being reported.");
      return;
    }

    setSubmittingReport(true);
    try {
      const res = await submitUserReport(reportType, reportedId.trim(), reportReason, reportDescription);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Report submitted. Trust & Safety team is investigating.");
        setReportedId("");
        setReportDescription("");
        setActiveTab("tickets");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit report.");
    } finally {
      setSubmittingReport(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1915]">Help & Safety Support</h1>
          <p className="text-sm text-[#7A7670]">
            Open assistance tickets, get contract dispute mediation, or report abusive marketplace participants.
          </p>
        </div>

        <div className="flex gap-2 self-start sm:self-auto">
          <Button
            variant={activeTab === "tickets" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab("tickets")}
          >
            <HelpCircle className="h-4 w-4 mr-1.5" /> Support Tickets
          </Button>
          <Button
            variant={activeTab === "report" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab("report")}
            className={activeTab === "report" ? "bg-red-700 hover:bg-red-800 text-white" : ""}
          >
            <AlertTriangle className="h-4 w-4 mr-1.5" /> Report Issue
          </Button>
        </div>
      </div>

      {activeTab === "tickets" ? (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-[#1A1915]">Your Active Tickets ({tickets.length})</h2>
            <Button variant="primary" size="sm" onClick={() => setIsNewTicketModalOpen(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Open New Ticket
            </Button>
          </div>

          {selectedTicket ? (
            /* Ticket Thread View */
            <div className="card p-6 bg-white border border-[#E5E3DC] rounded-xl shadow-xs space-y-6">
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#1B3A6B] font-bold">
                      {selectedTicket.ticket_number}
                    </span>
                    <Badge variant="blue" size="sm">
                      {selectedTicket.status}
                    </Badge>
                    <Badge variant="outline" size="sm">
                      {selectedTicket.category}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-[#1A1915] pt-1">
                    {selectedTicket.subject}
                  </h3>
                  <p className="text-xs text-[#7A7670]">
                    Opened on {new Date(selectedTicket.created_at).toLocaleString()}
                  </p>
                </div>

                <Button variant="secondary" size="sm" onClick={() => setSelectedTicket(null)}>
                  &larr; Back to Tickets
                </Button>
              </div>

              {/* Messages Thread */}
              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {(selectedTicket.ticket_messages || []).map((msg: any) => (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1"
                  >
                    <div className="flex justify-between text-[11px] font-semibold text-gray-500">
                      <span>Message</span>
                      <span>{new Date(msg.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-gray-900 whitespace-pre-line leading-relaxed">{msg.message}</p>
                  </div>
                ))}
              </div>

              {/* Reply Box */}
              <form onSubmit={handleSendReply} className="space-y-3 pt-3 border-t">
                <textarea
                  rows={3}
                  required
                  placeholder="Type your response to the support agent..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#1B3A6B]"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm" disabled={submittingReply}>
                    {submittingReply ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                    ) : (
                      <Send className="h-4 w-4 mr-1.5" />
                    )}
                    Send Reply
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            /* Ticket List */
            <div className="space-y-3">
              {tickets.length === 0 ? (
                <div className="card p-12 text-center bg-white border border-[#E5E3DC] space-y-3">
                  <div className="h-12 w-12 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto">
                    <HelpCircle className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm font-bold text-[#1A1915]">No support tickets</h3>
                  <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
                    Have questions about escrow, payout verification, or contract deliverables? Open a ticket to contact our support specialists.
                  </p>
                  <Button variant="secondary" size="sm" onClick={() => setIsNewTicketModalOpen(true)}>
                    <Plus className="h-4 w-4 mr-1.5" /> Open Support Ticket
                  </Button>
                </div>
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTicket(t)}
                    className="card p-4 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B]/40 cursor-pointer transition-all shadow-xs flex items-center justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#1B3A6B]">
                          {t.ticket_number}
                        </span>
                        <Badge variant="blue" size="sm">
                          {t.status}
                        </Badge>
                        <Badge variant="outline" size="sm">
                          {t.category}
                        </Badge>
                      </div>
                      <h4 className="font-bold text-sm text-[#1A1915]">{t.subject}</h4>
                      <p className="text-xs text-[#7A7670] line-clamp-1">{t.description}</p>
                    </div>

                    <div className="text-right text-xs text-[#7A7670] shrink-0 pl-4">
                      <span>{new Date(t.created_at).toLocaleDateString()}</span>
                      <span className="block font-semibold text-[#1B3A6B] pt-1">
                        View Thread &rarr;
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      ) : (
        /* Report Abusive Client / Job */
        <div className="card p-6 bg-white border border-[#E5E3DC] rounded-xl shadow-xs max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-3 border-b pb-4">
            <div className="h-10 w-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1A1915]">Submit Safety Report</h3>
              <p className="text-xs text-[#7A7670]">
                Workora prohibits harassment, off-platform payment coercion, and scam postings. Reports are audited confidentially.
              </p>
            </div>
          </div>

          <form onSubmit={handleReportSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                What are you reporting? *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReportType("user")}
                  className={`p-3 text-xs font-semibold rounded-xl border text-center transition-colors ${
                    reportType === "user"
                      ? "bg-blue-50 border-[#1B3A6B] text-[#1B3A6B]"
                      : "bg-gray-50 border-gray-200 text-gray-700"
                  }`}
                >
                  Client Account
                </button>
                <button
                  type="button"
                  onClick={() => setReportType("project")}
                  className={`p-3 text-xs font-semibold rounded-xl border text-center transition-colors ${
                    reportType === "project"
                      ? "bg-blue-50 border-[#1B3A6B] text-[#1B3A6B]"
                      : "bg-gray-50 border-gray-200 text-gray-700"
                  }`}
                >
                  Job / Project Post
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Target User ID or Project Slug / ID *
              </label>
              <input
                type="text"
                required
                placeholder="Enter client profile ID, user email, or project URL/ID"
                value={reportedId}
                onChange={(e) => setReportedId(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#1B3A6B]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Reason *
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white"
              >
                <option value="payment_outside_platform">Attempted off-platform payment</option>
                <option value="scam_phishing">Phishing or credential theft</option>
                <option value="harassment">Harassment or abusive language</option>
                <option value="unreasonable_scope_creep">Unreasonable refusal to approve deliverables</option>
                <option value="copyright_infringement">Copyright or IP violation</option>
                <option value="spam">Spam / automated solicitation</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Details & Evidence (optional links, chat transcripts)
              </label>
              <textarea
                rows={4}
                placeholder="Describe what occurred with specific timestamps or messages..."
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#1B3A6B]"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={submittingReport}
                className="bg-red-700 hover:bg-red-800 text-white"
              >
                {submittingReport ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 mr-1.5" />
                )}
                Submit Confidential Report
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: New Ticket */}
      {isNewTicketModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-gray-200">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-base text-[#1A1915]">Open New Support Ticket</h3>
              <button
                onClick={() => setIsNewTicketModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold text-xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Question regarding milestone escrow release"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Category</label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white"
                  >
                    <option value="billing">Billing & Payouts</option>
                    <option value="contracts">Contracts & Milestones</option>
                    <option value="assessments">Skill Assessments</option>
                    <option value="account">Account & Verification</option>
                    <option value="general">General Support</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Priority</label>
                  <select
                    value={ticketPriority}
                    onChange={(e) => setTicketPriority(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Detailed Description *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide complete context to help our support engineers assist you fast..."
                  value={ticketDescription}
                  onChange={(e) => setTicketDescription(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsNewTicketModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={submittingTicket}>
                  {submittingTicket ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
                  Submit Ticket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

