"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  FolderGit2,
  CheckCircle,
  AlertTriangle,
  Star,
  ExternalLink,
  ShieldCheck,
  Pause,
  Play,
  XCircle,
  Filter,
} from "lucide-react";
import { moderateAdminProject } from "@/app/actions/super-admin";

interface ProjectsAdminClientViewProps {
  initialData: {
    projects: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function ProjectsAdminClientView({ initialData }: ProjectsAdminClientViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [targetProject, setTargetProject] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [toggleFeatured, setToggleFeatured] = useState<boolean | null>(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    router.push(`/super-admin/projects?${params.toString()}`);
  };

  const handleExecute = async () => {
    if (!targetProject) return;
    if (!reason || reason.trim().length < 5) {
      setErrorMsg("Justification reason (at least 5 characters) is required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const updates: any = {};
      if (newStatus) updates.status = newStatus;
      if (typeof toggleFeatured === "boolean") updates.is_featured = toggleFeatured;

      await moderateAdminProject(targetProject.id, updates, reason);

      setSuccessMsg(`Project "${targetProject.title}" successfully updated.`);
      setTargetProject(null);
      setNewStatus("");
      setToggleFeatured(null);
      setReason("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update project");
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
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
              Marketplace Operations
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <FolderGit2 className="h-6 w-6 text-blue-400" />
            Project Moderation Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Audit job listings, feature placements, proposal activity, and status compliance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-blue-400 border border-slate-800 rounded-lg">
            {initialData.total} Total Projects
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-center"
      >
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search projects by title, description or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500 text-white placeholder-slate-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Filter className="h-3.5 w-3.5" />
            Apply Filters
          </button>
        </div>
      </form>

      {/* Projects Table */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Project Title</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Budget Range</th>
                <th className="py-3 px-4">Proposals</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Featured</th>
                <th className="py-3 px-4 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {initialData.projects.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No marketplace projects match this criteria.
                  </td>
                </tr>
              ) : (
                initialData.projects.map((p) => {
                  return (
                    <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-white max-w-sm truncate">{p.title}</div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">{p.id}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-slate-300 font-medium">
                          {p.client?.full_name || p.client?.company_name || "Unknown"}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">{p.client_id?.slice(0, 8)}...</div>
                      </td>

                      <td className="py-3 px-4 font-mono font-medium text-slate-300">
                        ${p.budget_min || 0} - ${p.budget_max || 0}
                      </td>

                      <td className="py-3 px-4 font-mono font-medium text-blue-400">
                        {p.proposal_count || 0}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                            p.status === "published"
                              ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                              : p.status === "in_progress"
                              ? "bg-blue-950/60 text-blue-300 border border-blue-800"
                              : p.status === "draft"
                              ? "bg-slate-800 text-slate-400 border border-slate-700"
                              : "bg-rose-950/60 text-rose-300 border border-rose-800"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {p.is_featured ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-950/60 text-amber-300 border border-amber-800">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> Featured
                          </span>
                        ) : (
                          <span className="text-slate-500 font-mono text-[10px]">Standard</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setTargetProject(p);
                              setToggleFeatured(!p.is_featured);
                              setNewStatus("");
                              setReason("");
                            }}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                              p.is_featured
                                ? "bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30"
                                : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                            }`}
                          >
                            {p.is_featured ? "Unfeature" : "Feature"}
                          </button>

                          {p.status === "published" ? (
                            <button
                              onClick={() => {
                                setTargetProject(p);
                                setNewStatus("cancelled");
                                setToggleFeatured(null);
                                setReason("");
                              }}
                              className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded text-[11px] font-medium transition-colors"
                            >
                              Unpublish
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setTargetProject(p);
                                setNewStatus("published");
                                setToggleFeatured(null);
                                setReason("");
                              }}
                              className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-[11px] font-medium transition-colors"
                            >
                              Publish
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Moderation Action Modal */}
      {targetProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
                <FolderGit2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">
                  Moderate Marketplace Listing
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5 truncate max-w-xs">{targetProject.title}</p>
              </div>
            </div>

            <div className="space-y-3">
              {newStatus && (
                <div className="text-xs font-mono">
                  <span className="text-slate-400">Target Status:</span>{" "}
                  <span className="font-bold text-emerald-400 uppercase">{newStatus}</span>
                </div>
              )}
              {typeof toggleFeatured === "boolean" && (
                <div className="text-xs font-mono">
                  <span className="text-slate-400">Featured Placement:</span>{" "}
                  <span className="font-bold text-amber-400">
                    {toggleFeatured ? "ENABLE FEATURED" : "DISABLE FEATURED"}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Justification note for immutable audit log:
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="State the regulatory or operational basis for this change..."
                  className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500 text-white placeholder-slate-600"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setTargetProject(null);
                  setNewStatus("");
                  setToggleFeatured(null);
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
                {isSubmitting ? "Committing..." : "Commit Change"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
