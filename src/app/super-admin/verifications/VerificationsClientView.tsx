"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle,
  XCircle,
  Building,
  User,
  Clock,
  ShieldCheck,
  Eye,
  FileText,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import {
  verifyClientBusinessStatus,
  verifyFreelancerIdentityStatus,
} from "@/app/actions/super-admin";

interface VerificationsClientViewProps {
  queue: {
    freelancers: any[];
    clients: any[];
  };
}

export function VerificationsClientView({ queue }: VerificationsClientViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"freelancers" | "clients">(
    queue.freelancers.length === 0 && queue.clients.length > 0 ? "clients" : "freelancers"
  );

  const [targetItem, setTargetItem] = useState<{ type: "freelancer" | "client"; item: any } | null>(null);
  const [decision, setDecision] = useState<"verified" | "rejected" | null>(null);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleExecute = async () => {
    if (!targetItem || !decision) return;
    if (!notes || notes.trim().length < 5) {
      setErrorMsg("Verification audit compliance requires notes of at least 5 characters.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const result =
        targetItem.type === "freelancer"
          ? await verifyFreelancerIdentityStatus(targetItem.item.id, decision, notes)
          : await verifyClientBusinessStatus(targetItem.item.id, decision, notes);

      const emailNote = result?.emailDelivery?.sent
        ? " Confirmation email sent to user."
        : result?.emailDelivery?.skippedReason
        ? ` Email skipped (${result.emailDelivery.skippedReason}).`
        : result?.emailDelivery?.error
        ? ` Email failed (${result.emailDelivery.error}).`
        : "";

      setSuccessMsg(
        `Verification status for ${targetItem.item.full_name || targetItem.item.company_name} updated to ${decision.toUpperCase()}.${emailNote}`
      );
      setTargetItem(null);
      setDecision(null);
      setNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process verification");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
              KYC & Compliance
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <BadgeCheck className="h-6 w-6 text-emerald-400" />
            Verification Queue & Compliance
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Audit freelancer government ID proofs, KYC documents, and client corporate registrations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-emerald-400 border border-slate-800 rounded-lg">
            {queue.freelancers.length + queue.clients.length} Requests in Queue
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab("freelancers")}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "freelancers"
              ? "border-emerald-500 text-emerald-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>Freelancers Identity KYC</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 font-mono border border-emerald-500/20">
            {queue.freelancers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("clients")}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "clients"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Building className="h-3.5 w-3.5" />
          <span>Client Business Verification</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-500/10 text-blue-400 font-mono border border-blue-500/20">
            {queue.clients.length}
          </span>
        </button>
      </div>

      {/* Freelancers KYC Queue */}
      {activeTab === "freelancers" && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Freelancer</th>
                  <th className="py-3 px-4">Headline &amp; Region</th>
                  <th className="py-3 px-4">ID / KYC Document</th>
                  <th className="py-3 px-4">KYC Status</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Review Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {queue.freelancers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No pending freelancer identity verification requests.
                    </td>
                  </tr>
                ) : (
                  queue.freelancers.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">
                          {f.full_name || "Freelancer"}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">{f.user?.email}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-300 max-w-xs">
                        <div className="truncate">{f.professional_headline || "Freelancer Profile"}</div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {f.country || "Country not set"} · {f.hourly_rate ? `$${f.hourly_rate}/hr` : "Rate unset"}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {f.verificationDocument ? (
                          <div className="space-y-0.5">
                            <div className="text-[11px] font-mono text-emerald-300 flex items-center gap-1 truncate max-w-[180px]">
                              <FileText className="h-3 w-3 shrink-0" />
                              <span className="truncate">{f.verificationDocument.fileName}</span>
                            </div>
                            {f.verificationDocument.signedUrl && (
                              <a
                                href={f.verificationDocument.signedUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] font-mono text-blue-400 hover:underline"
                              >
                                View ID File <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400">
                            <AlertTriangle className="h-3 w-3" /> No file uploaded
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold bg-amber-950/60 text-amber-300 border border-amber-800">
                          {f.identity_verification_status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {new Date(f.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/super-admin/freelancers/${f.id}`}
                            className="px-2 py-1 bg-[#070B14] hover:bg-slate-800 text-slate-300 border border-slate-700 rounded text-[11px] font-mono inline-flex items-center gap-1 transition-colors"
                          >
                            <Eye className="h-3 w-3" /> Inspect
                          </Link>
                          <button
                            onClick={() => {
                              setTargetItem({ type: "freelancer", item: f });
                              setDecision("verified");
                              setNotes("");
                            }}
                            className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium rounded text-[11px] transition-colors"
                          >
                            Approve KYC
                          </button>
                          <button
                            onClick={() => {
                              setTargetItem({ type: "freelancer", item: f });
                              setDecision("rejected");
                              setNotes("");
                            }}
                            className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-medium rounded text-[11px] transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Clients Business Queue */}
      {activeTab === "clients" && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Client / Company</th>
                  <th className="py-3 px-4">Industry &amp; Website</th>
                  <th className="py-3 px-4">Company Document</th>
                  <th className="py-3 px-4">Business Status</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Review Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {queue.clients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No pending client corporate verification requests.
                    </td>
                  </tr>
                ) : (
                  queue.clients.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">
                          {c.company_name || c.full_name || "Company"}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {c.full_name} · {c.user?.email}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-400 text-[11px] max-w-xs">
                        <div className="text-slate-300 truncate">{c.industry || "Industry unset"} · {c.country || "Country unset"}</div>
                        <div className="font-mono truncate mt-0.5">{c.company_website || "No website"}</div>
                      </td>

                      <td className="py-3 px-4">
                        {c.verificationDocument ? (
                          <div className="space-y-0.5">
                            <div className="text-[11px] font-mono text-emerald-300 flex items-center gap-1 truncate max-w-[180px]">
                              <FileText className="h-3 w-3 shrink-0" />
                              <span className="truncate">{c.verificationDocument.fileName}</span>
                            </div>
                            {c.verificationDocument.signedUrl && (
                              <a
                                href={c.verificationDocument.signedUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] font-mono text-blue-400 hover:underline"
                              >
                                View Doc ({c.verificationDocument.fileSize}) <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400">
                            <AlertTriangle className="h-3 w-3" /> No doc uploaded
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold bg-amber-950/60 text-amber-300 border border-amber-800">
                          {c.business_verification_status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {new Date(c.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/super-admin/clients/${c.id}`}
                            className="px-2 py-1 bg-[#070B14] hover:bg-slate-800 text-slate-300 border border-slate-700 rounded text-[11px] font-mono inline-flex items-center gap-1 transition-colors"
                          >
                            <Eye className="h-3 w-3" /> Inspect
                          </Link>
                          <button
                            onClick={() => {
                              setTargetItem({ type: "client", item: c });
                              setDecision("verified");
                              setNotes("");
                            }}
                            className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium rounded text-[11px] transition-colors"
                          >
                            Approve Business
                          </button>
                          <button
                            onClick={() => {
                              setTargetItem({ type: "client", item: c });
                              setDecision("rejected");
                              setNotes("");
                            }}
                            className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-medium rounded text-[11px] transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Decision Modal */}
      {targetItem && decision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">
              Verification Compliance Decision
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Entity: {targetItem.item.full_name || targetItem.item.company_name}
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400">Decision: </span>
                <span
                  className={`font-mono font-bold uppercase ${
                    decision === "verified" ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {decision}
                </span>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Compliance Notes / Reason:
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Document inspection notes, KYC register record, or rejection cause..."
                  className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 font-mono"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setTargetItem(null);
                  setDecision(null);
                }}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecute}
                disabled={isSubmitting}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors ${
                  decision === "verified"
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : "bg-rose-600 hover:bg-rose-500"
                }`}
              >
                {isSubmitting ? "Committing..." : "Commit Decision"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
