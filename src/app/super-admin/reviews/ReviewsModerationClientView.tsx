"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Star,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  Search,
  Lock,
} from "lucide-react";
import { moderateAdminReview } from "@/app/actions/super-admin";

interface ReviewsModerationClientViewProps {
  initialData: {
    reviews: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function ReviewsModerationClientView({ initialData }: ReviewsModerationClientViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [targetReview, setTargetReview] = useState<any | null>(null);
  const [actionType, setActionType] = useState<"hide" | "restore" | null>(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleExecute = async () => {
    if (!targetReview || !actionType) return;
    if (!reason || reason.trim().length < 10) {
      setErrorMsg("Reputation Integrity Policy requires a minimum 10-character justification note.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await moderateAdminReview(targetReview.id, actionType, reason);
      setSuccessMsg(`Review visibility successfully updated to: ${actionType.toUpperCase()}. Audit log sealed.`);
      setTargetReview(null);
      setActionType(null);
      setReason("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Moderation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredReviews = initialData.reviews.filter(
    (r) =>
      r.title?.toLowerCase().includes(search.toLowerCase()) ||
      r.comment?.toLowerCase().includes(search.toLowerCase()) ||
      r.reviewer?.email?.toLowerCase().includes(search.toLowerCase()) ||
      r.reviewee?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium">
              Reputation Integrity
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Star className="h-6 w-6 text-amber-400 fill-amber-400" />
            Reviews & Reputation Protection
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Strict policy enforcement: ratings and feedback cannot be manipulated or erased. Super Admin moderation preserves immutable database history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-amber-300 border border-slate-800 rounded-lg">
            {initialData.total} Total Reviews
          </span>
        </div>
      </div>

      {/* Strict Policy Banner */}
      <div className="p-4 rounded-xl bg-[#0A0E1A] border border-blue-500/30 flex items-start gap-3">
        <Lock className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs">
          <span className="font-bold text-blue-300 block mb-0.5 font-mono uppercase tracking-wide">
            IMMUTABLE REPUTATION INTEGRITY POLICY
          </span>
          <span className="text-slate-400">
            Reviews cannot be deleted by clients, freelancers, or standard support staff.
            Only verified Super Administrators may suppress malicious, abusive, or doxxing reviews from public view.
            Original ratings, text comments, and timestamps remain permanently preserved in the database and audit trail.
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search reviews by comment content, reviewer or reviewee email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500 text-white placeholder-slate-500"
          />
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Contract / Review</th>
                <th className="py-3 px-4">Rating</th>
                <th className="py-3 px-4">Reviewer</th>
                <th className="py-3 px-4">Reviewee</th>
                <th className="py-3 px-4">Public Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {filteredReviews.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No reviews in database matching query.
                  </td>
                </tr>
              ) : (
                filteredReviews.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-white max-w-sm truncate">
                        {r.title || r.contract?.title || "Review"}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-sm mt-0.5 font-mono">
                        &quot;{r.comment || "No comment provided"}&quot;
                      </div>
                    </td>

                    <td className="py-3 px-4 font-bold text-amber-400 whitespace-nowrap">
                      {"★".repeat(r.rating || 5)}{" "}
                      <span className="text-[10px] text-slate-500 font-mono font-normal">({r.rating}/5)</span>
                    </td>

                    <td className="py-3 px-4 text-slate-300">
                      <span className="font-mono text-[11px]">{r.reviewer?.email || "Unknown"}</span>
                    </td>

                    <td className="py-3 px-4 text-slate-300">
                      <span className="font-mono text-[11px]">{r.reviewee?.email || "Unknown"}</span>
                    </td>

                    <td className="py-3 px-4">
                      {r.is_public !== false ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-800">
                          <Eye className="h-3 w-3" /> Public
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-rose-950/60 text-rose-300 border border-rose-800">
                          <EyeOff className="h-3 w-3" /> Hidden
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {r.is_public !== false ? (
                        <button
                          onClick={() => {
                            setTargetReview(r);
                            setActionType("hide");
                            setReason("");
                          }}
                          className="px-2.5 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-medium text-[11px] transition-colors"
                        >
                          Hide Review
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setTargetReview(r);
                            setActionType("restore");
                            setReason("");
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium text-[11px] transition-colors"
                        >
                          Restore
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Moderation Modal */}
      {targetReview && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">
              Super Admin Review Moderation
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Contract: {targetReview.contract?.title || targetReview.id}
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400">Action: </span>
                <span className="font-mono font-bold uppercase text-blue-400">
                  {actionType === "hide" ? "Suppress from Public Display" : "Restore to Public Display"}
                </span>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Mandatory Legal/Policy Rationale (Min 10 characters):
                </label>
                <textarea
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Detail the specific policy breach (e.g. Terms of Service Sec 4.2 dox violation, defamatory content, harassment)..."
                  className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 font-mono"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setTargetReview(null);
                  setActionType(null);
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
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                {isSubmitting ? "Committing..." : "Confirm & Seal Log"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
