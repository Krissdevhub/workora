"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Scale,
  AlertTriangle,
  CheckCircle,
  Clock,
  ShieldAlert,
  FileText,
  User,
  Gavel,
} from "lucide-react";
import { resolveAdminDispute } from "@/app/actions/super-admin";

interface DisputesClientViewProps {
  initialData: {
    disputes: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function DisputesClientView({ initialData }: DisputesClientViewProps) {
  const router = useRouter();
  const [targetDispute, setTargetDispute] = useState<any | null>(null);
  const [resolutionStatus, setResolutionStatus] = useState<"resolved" | "closed" | "under_review">("resolved");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleResolve = async () => {
    if (!targetDispute) return;
    if (!resolutionNotes || resolutionNotes.trim().length < 5) {
      setErrorMsg("Comprehensive resolution reasoning (at least 5 characters) is required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await resolveAdminDispute(
        targetDispute.id,
        { status: resolutionStatus, resolutionNotes },
        `Administrative mediation verdict: ${resolutionStatus}`
      );
      setSuccessMsg(`Dispute ${targetDispute.id} updated to ${resolutionStatus.toUpperCase()}.`);
      setTargetDispute(null);
      setResolutionNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to resolve dispute");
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
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium">
              Legal Arbitration
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Scale className="h-6 w-6 text-amber-400" />
            Dispute Mediation Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Impartial arbitration, milestone escrow disputes, evidence examination, and binding resolution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-amber-300 border border-slate-800 rounded-lg">
            {initialData.total} Total Disputes
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Disputes Table */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Dispute Case / Reason</th>
                <th className="py-3 px-4">Contract</th>
                <th className="py-3 px-4">Raised By</th>
                <th className="py-3 px-4">Against</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Arbitration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {initialData.disputes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No active disputes found in marketplace.
                  </td>
                </tr>
              ) : (
                initialData.disputes.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{d.reason}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5 font-mono">
                        {d.description}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-medium text-white">
                      {d.contract?.title || "Contract"}
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-400 text-[11px]">
                        {d.raised_by_user?.email || "User"}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-400 text-[11px]">
                        {d.against_user_record?.email || "User"}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                          d.status === "resolved"
                            ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                            : d.status === "open"
                            ? "bg-rose-950/60 text-rose-300 border border-rose-800"
                            : "bg-amber-950/60 text-amber-300 border border-amber-800"
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(d.created_at).toLocaleDateString()}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setTargetDispute(d);
                          setResolutionStatus("resolved");
                          setResolutionNotes(d.resolution || "");
                        }}
                        className="px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium text-[11px] transition-colors"
                      >
                        Mediate Case
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mediation Decision Modal */}
      {targetDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <Gavel className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">
                  Dispute Arbitration Decision
                </h3>
                <p className="text-xs text-slate-400 font-mono">Case ID: {targetDispute.id}</p>
              </div>
            </div>

            <div className="p-3 bg-[#070B14] border border-slate-800 rounded-lg text-xs space-y-1">
              <div className="text-white">
                <span className="font-semibold text-slate-400">Reason: </span>
                {targetDispute.reason}
              </div>
              <div className="text-slate-400">
                <span className="font-semibold text-slate-400">Description: </span>
                {targetDispute.description}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">
                  Arbitration Verdict Status:
                </label>
                <select
                  value={resolutionStatus}
                  onChange={(e: any) => setResolutionStatus(e.target.value)}
                  className="w-full p-2 bg-[#070B14] border border-slate-800 rounded-lg text-white font-mono focus:outline-none focus:border-blue-500"
                >
                  <option value="resolved">Resolved (Verdict Finalized)</option>
                  <option value="under_review">Under Active Review</option>
                  <option value="closed">Closed (Dismissed)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Binding Resolution Memorandum:
                </label>
                <textarea
                  rows={4}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Detail the escrow split, refund conditions, or terms of settlement..."
                  className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 font-mono"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setTargetDispute(null)}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResolve}
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                {isSubmitting ? "Submitting Verdict..." : "Commit Arbitration"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
