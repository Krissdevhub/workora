"use client";

import * as React from "react";
import Link from "next/link";
import {
  FolderGit2,
  Sparkles,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Plus,
} from "lucide-react";
import {
  seedSampleProjects,
  removeSampleProjects,
  toggleSampleProjectsVisibility,
} from "@/app/actions/admin";

interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  budget_min: number;
  budget_max: number;
  currency: string;
  status: string;
  visibility: string;
  is_sample: boolean;
  proposal_count: number;
  created_at: string;
}

interface Props {
  initialProjects: ProjectItem[];
  sampleCount: number;
  activeSampleCount: number;
  genuineCount: number;
}

export default function AdminProjectsClientView({
  initialProjects,
  sampleCount: initSampleCount,
  activeSampleCount: initActiveSampleCount,
  genuineCount: initGenuineCount,
}: Props) {
  const [projects, setProjects] = React.useState<ProjectItem[]>(initialProjects);
  const [sampleCount, setSampleCount] = React.useState(initSampleCount);
  const [activeSampleCount, setActiveSampleCount] = React.useState(initActiveSampleCount);
  const [genuineCount] = React.useState(initGenuineCount);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleSeed = async () => {
    setIsProcessing(true);
    setFeedback(null);
    const res = await seedSampleProjects();
    setIsProcessing(false);

    if (res.error) {
      setFeedback({ type: "error", message: res.error });
    } else {
      setFeedback({ type: "success", message: res.message || "Seeded sample projects successfully." });
      window.location.reload();
    }
  };

  const handleToggleVisibility = async (makeVisible: boolean) => {
    setIsProcessing(true);
    setFeedback(null);
    const res = await toggleSampleProjectsVisibility(makeVisible);
    setIsProcessing(false);

    if (res.error) {
      setFeedback({ type: "error", message: res.error });
    } else {
      setFeedback({ type: "success", message: res.message || "Updated visibility." });
      setActiveSampleCount(makeVisible ? sampleCount : 0);
      setProjects((prev) =>
        prev.map((p) =>
          p.is_sample ? { ...p, status: makeVisible ? "published" : "draft" } : p
        )
      );
    }
  };

  const handleRemove = async () => {
    if (!confirm("Are you sure you want to remove all 12 Early Access sample listings? Real client projects will NOT be affected.")) {
      return;
    }
    setIsProcessing(true);
    setFeedback(null);
    const res = await removeSampleProjects();
    setIsProcessing(false);

    if (res.error) {
      setFeedback({ type: "error", message: res.error });
    } else {
      setFeedback({ type: "success", message: res.message || "Removed sample projects successfully." });
      setSampleCount(0);
      setActiveSampleCount(0);
      setProjects((prev) => prev.filter((p) => !p.is_sample));
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <FolderGit2 className="h-6 w-6 text-[#1B3A6B]" />
            Project Moderation &amp; Early Access Samples
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Supervise active marketplace listings, control demonstration sample project visibility, and monitor proposal activities.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/browse-projects"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Public Discovery
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs flex items-start gap-3 border ${
            feedback.type === "success"
              ? "bg-green-50 text-green-900 border-green-200"
              : "bg-red-50 text-red-900 border-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed">{feedback.message}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Total Projects in Database
          </span>
          <span className="text-2xl font-bold text-gray-900">
            {projects.length}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            {genuineCount} genuine • {sampleCount} samples
          </span>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-blue-700 block mb-1">
            Early Access Sample Catalogue
          </span>
          <span className="text-2xl font-bold text-[#1B3A6B]">
            {sampleCount}
          </span>
          <span className="text-[11px] text-blue-600 block mt-1">
            {sampleCount >= 12 ? "Complete 12-category catalogue" : "Partial or unseeded"}
          </span>
        </div>

        <div className="rounded-xl border border-green-200 bg-green-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-green-700 block mb-1">
            Publicly Visible Samples
          </span>
          <span className="text-2xl font-bold text-green-700">
            {activeSampleCount}
          </span>
          <span className="text-[11px] text-green-600 block mt-1">
            {activeSampleCount > 0 ? "Appearing on /browse-projects" : "Hidden from discovery"}
          </span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Genuine Client Projects
          </span>
          <span className="text-2xl font-bold text-purple-700">
            {genuineCount}
          </span>
          <span className="text-[11px] text-purple-600 block mt-1">
            Live client postings
          </span>
        </div>
      </div>

      {/* Management Operations Toolbar */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#1B3A6B]" />
              Sample Listing Controls
            </h2>
            <p className="text-xs text-gray-400">
              Control the 12 Early Access demonstration projects without affecting live client posts
            </p>
          </div>
          <span className="badge badge-blue text-[10px]">Superuser Tooling</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleSeed}
            disabled={isProcessing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#1B3A6B] hover:bg-[#152e55] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Seed 12 Sample Projects
          </button>

          {activeSampleCount > 0 ? (
            <button
              onClick={() => handleToggleVisibility(false)}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <EyeOff className="h-3.5 w-3.5 text-amber-700" />
              Hide Samples from Discovery
            </button>
          ) : (
            <button
              onClick={() => handleToggleVisibility(true)}
              disabled={isProcessing || sampleCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-green-800 bg-green-50 hover:bg-green-100 border border-green-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Eye className="h-3.5 w-3.5 text-green-700" />
              Publish Samples to Discovery
            </button>
          )}

          <button
            onClick={handleRemove}
            disabled={isProcessing || sampleCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer disabled:opacity-50 ml-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove All Samples
          </button>
        </div>
      </div>

      {/* Projects Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900">
              All Platform Projects ({projects.length})
            </h2>
            <p className="text-xs text-gray-400">
              Live database records including sample demonstration listings
            </p>
          </div>
          <span className="badge badge-gray text-[10px]">Database Registry</span>
        </div>

        {projects.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-400">
            No projects registered in database. Click &ldquo;Seed 12 Sample Projects&rdquo; above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-gray-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-5 font-semibold">Title &amp; Type</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Budget</th>
                  <th className="py-3 px-4 font-semibold text-center">Proposals</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {projects.map((proj) => (
                  <tr key={proj.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-5 max-w-sm">
                      <div className="font-bold text-gray-900 truncate">
                        {proj.title}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {proj.is_sample ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                            <Sparkles className="h-2.5 w-2.5" /> Early Access Sample
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                            <ShieldCheck className="h-2.5 w-2.5" /> Live Client Post
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-gray-400 truncate">
                          {proj.slug}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-gray-600 font-medium">
                      {proj.category || "General"}
                    </td>

                    <td className="py-3 px-4 text-gray-900 font-semibold">
                      ${proj.budget_min?.toLocaleString()} - ${proj.budget_max?.toLocaleString()}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded text-[11px]">
                        {proj.proposal_count || 0}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`badge text-[10px] font-semibold ${
                          proj.status === "published"
                            ? "badge-green"
                            : proj.status === "draft"
                            ? "badge-yellow"
                            : "badge-gray"
                        }`}
                      >
                        {proj.status}
                      </span>
                    </td>

                    <td className="py-3 px-5 text-right">
                      <Link
                        href={`/browse-projects?id=${proj.id}`}
                        target="_blank"
                        className="text-blue-700 hover:underline font-semibold inline-flex items-center gap-1 text-xs"
                      >
                        Inspect <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

