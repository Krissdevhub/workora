"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  PauseCircle,
  PlayCircle,
  XCircle,
  Loader2,
  DollarSign,
  Calendar,
} from "lucide-react";
import {
  updateClientProject,
  updateProjectStatus,
  deleteClientProject,
} from "@/app/actions/client";

interface EditProjectFormProps {
  project: any;
  categories: any[];
  hasProposals: boolean;
  hasContracts: boolean;
}

export default function EditProjectForm({
  project,
  categories,
  hasProposals,
  hasContracts,
}: EditProjectFormProps) {
  const router = useRouter();

  const [title, setTitle] = React.useState(project.title || "");
  const [description, setDescription] = React.useState(project.description || "");
  const [categoryId, setCategoryId] = React.useState(project.category_id || "");
  const [projectType, setProjectType] = React.useState<"fixed" | "hourly">(
    project.project_type || "fixed"
  );
  const [budgetMin, setBudgetMin] = React.useState<number>(project.budget_min || 1000);
  const [budgetMax, setBudgetMax] = React.useState<number>(project.budget_max || 2500);
  const [currency, setCurrency] = React.useState(project.currency || "USD");
  const [experienceLevel, setExperienceLevel] = React.useState<"entry" | "intermediate" | "expert">(
    project.experience_level || "intermediate"
  );
  const [deadline, setDeadline] = React.useState(project.deadline || "");
  const initialEffectiveStatus =
    project.status === "paused" || project.visibility === "paused"
      ? "paused"
      : project.status || "published";
  const [currentStatus, setCurrentStatus] = React.useState(initialEffectiveStatus);

  const [saving, setSaving] = React.useState(false);
  const [statusLoading, setStatusLoading] = React.useState(false);
  const [closeLoading, setCloseLoading] = React.useState(false);
  const [deleteLoading, setDeleteLoading] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [confirmClose, setConfirmClose] = React.useState(false);
  const actionLockRef = React.useRef(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (actionLockRef.current || saving) return;

    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (trimmedTitle.length < 10) {
      setMessage({ type: "error", text: "Project title must be at least 10 characters." });
      return;
    }
    if (trimmedDesc.length < 50) {
      setMessage({ type: "error", text: "Project description must be at least 50 characters." });
      return;
    }
    if (Number(budgetMin) <= 0 || Number(budgetMax) <= 0) {
      setMessage({ type: "error", text: "Budget values must be greater than zero." });
      return;
    }
    if (Number(budgetMin) > Number(budgetMax)) {
      setMessage({ type: "error", text: "Minimum budget cannot exceed maximum budget." });
      return;
    }

    actionLockRef.current = true;
    setSaving(true);
    setMessage(null);

    try {
      await updateClientProject(project.id, {
        title: trimmedTitle,
        description: trimmedDesc,
        categoryId: categoryId || undefined,
        projectType,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        currency,
        experienceLevel,
        deadline: deadline || undefined,
      });
      setMessage({ type: "success", text: "Project updated successfully!" });
      router.refresh();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to update project." });
    } finally {
      actionLockRef.current = false;
      setSaving(false);
    }
  }

  async function handleStatusChange(newStatus: string) {
    if (actionLockRef.current || statusLoading) return;
    actionLockRef.current = true;
    setStatusLoading(true);
    setMessage(null);

    try {
      await updateProjectStatus(project.id, newStatus);
      setCurrentStatus(newStatus);
      setMessage({ type: "success", text: `Project status updated to ${newStatus}.` });
      router.refresh();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to update status." });
    } finally {
      actionLockRef.current = false;
      setStatusLoading(false);
    }
  }

  async function handleCloseProject() {
    if (actionLockRef.current || closeLoading) return;
    actionLockRef.current = true;
    setCloseLoading(true);
    setMessage(null);

    try {
      await updateProjectStatus(project.id, "closed");
      setCurrentStatus("closed");
      setConfirmClose(false);
      setMessage({
        type: "success",
        text: "Project closed successfully. It is no longer accepting proposals.",
      });
      router.refresh();
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Failed to close project.",
      });
      setConfirmClose(false);
    } finally {
      actionLockRef.current = false;
      setCloseLoading(false);
    }
  }

  async function handleDelete() {
    if (actionLockRef.current || deleteLoading) return;
    actionLockRef.current = true;
    setDeleteLoading(true);
    try {
      await deleteClientProject(project.id);
      router.push("/dashboard/client/projects");
      router.refresh();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to delete project." });
      actionLockRef.current = false;
      setDeleteLoading(false);
      setConfirmDelete(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {message && (
        <div
          className={`p-4 rounded-xl text-xs sm:text-sm font-medium border flex items-center justify-between ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {hasProposals && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Active Proposals Notice:</strong> This project already has candidate proposals. Modifying budget or deliverable requirements will notify participating freelancers.
          </div>
        </div>
      )}

      {/* Status Management Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs text-gray-400 uppercase font-semibold">Current Lifecycle Status</span>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase ${
                currentStatus === "published" || currentStatus === "receiving_proposals"
                  ? "bg-emerald-100 text-emerald-800"
                  : currentStatus === "paused"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {currentStatus.replace("_", " ")}
            </span>
            <span className="text-xs text-gray-500">
              {currentStatus === "published" || currentStatus === "receiving_proposals"
                ? "Open and receiving candidate proposals"
                : currentStatus === "paused"
                ? "Paused — temporarily hidden from marketplace and not accepting new proposals"
                : "Closed — no longer accepting new proposals"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentStatus === "published" || currentStatus === "receiving_proposals" ? (
            <button
              type="button"
              disabled={statusLoading || closeLoading}
              onClick={() => handleStatusChange("paused")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {statusLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PauseCircle className="h-3.5 w-3.5" />
              )}
              <span>Pause Project</span>
            </button>
          ) : currentStatus === "paused" ? (
            <button
              type="button"
              disabled={statusLoading || closeLoading}
              onClick={() => handleStatusChange("published")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {statusLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlayCircle className="h-3.5 w-3.5" />
              )}
              <span>Resume Project</span>
            </button>
          ) : currentStatus === "closed" ? (
            <button
              type="button"
              disabled={statusLoading || closeLoading}
              onClick={() => handleStatusChange("published")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {statusLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlayCircle className="h-3.5 w-3.5" />
              )}
              <span>Re-open Project</span>
            </button>
          ) : null}

          {currentStatus !== "closed" && (
            <button
              type="button"
              disabled={statusLoading || closeLoading}
              onClick={() => setConfirmClose(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Close Project</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Edit Form */}
      <form noValidate onSubmit={handleSave} className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-5">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Project Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 font-medium"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-blue-500 font-medium"
            >
              <option value="">Select a Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Contract Billing Model
            </label>
            <select
              disabled={hasContracts}
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as any)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-blue-500 disabled:bg-gray-100"
            >
              <option value="fixed">Fixed Price</option>
              <option value="hourly">Hourly Rate</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Minimum Budget ({currency})
            </label>
            <input
              type="number"
              disabled={hasContracts}
              value={budgetMin}
              onChange={(e) => setBudgetMin(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 disabled:bg-gray-100 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Maximum Budget ({currency})
            </label>
            <input
              type="number"
              disabled={hasContracts}
              value={budgetMax}
              onChange={(e) => setBudgetMax(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 disabled:bg-gray-100 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Experience Level
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as any)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="entry">Entry Level (Junior Specialist)</option>
              <option value="intermediate">Intermediate (Standard Professional)</option>
              <option value="expert">Expert / Staff Specialist</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              <span>Project Target Deadline</span>
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Deliverable Description &amp; Technical Scope *
          </label>
          <textarea
            rows={6}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 leading-relaxed"
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div>
            {!hasContracts && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Project</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-white shadow-xs hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: "#1B3A6B" }}
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Save Project Changes</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Close Project Confirmation Modal */}
      {confirmClose && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Confirm Project Closure</h3>
                <p className="text-xs text-gray-500">Stop accepting proposals for this project</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-gray-600 leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-200/70">
              <p>
                Are you sure you want to close &quot;<strong>{project.title}</strong>&quot;?
              </p>
              <ul className="list-disc pl-4 space-y-1 text-gray-600">
                <li>
                  This project will <strong>stop accepting new proposals</strong> immediately.
                </li>
                <li>
                  The listing will be removed from marketplace discovery and talent search.
                </li>
                <li>
                  All <strong>existing proposals, contracts, milestones, and project history will be safely preserved</strong>.
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                disabled={closeLoading}
                onClick={() => setConfirmClose(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={closeLoading}
                onClick={handleCloseProject}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gray-900 hover:bg-black rounded-lg transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {closeLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Closing Project...</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Confirm Close</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900">Confirm Project Deletion</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to delete &quot;<strong>{project.title}</strong>&quot;? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                {deleteLoading ? "Deleting..." : "Yes, Delete Project"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

