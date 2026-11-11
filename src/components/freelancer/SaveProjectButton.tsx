"use client";

import * as React from "react";
import { Bookmark, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toggleSaveProject } from "@/app/actions/freelancer";

interface SaveProjectButtonProps {
  projectId: string;
  initialSaved?: boolean;
  className?: string;
}

export function SaveProjectButton({
  projectId,
  initialSaved = false,
  className = "",
}: SaveProjectButtonProps) {
  const [isSaved, setIsSaved] = React.useState(initialSaved);
  const [loading, setLoading] = React.useState(false);

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (loading) return;
    setLoading(true);

    try {
      const res = await toggleSaveProject(projectId);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setIsSaved(res.isSaved);
      toast.success(res.isSaved ? "Project bookmarked!" : "Project removed from saved list.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update saved project.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      className={`inline-flex items-center justify-center p-2 rounded-lg border transition-all cursor-pointer ${
        isSaved
          ? "bg-blue-50 border-blue-200 text-blue-700"
          : "bg-white border-gray-200 text-gray-400 hover:text-gray-600 hover:border-gray-300"
      } ${className}`}
      title={isSaved ? "Remove from saved projects" : "Save project for later"}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
      ) : (
        <Bookmark className={`h-4 w-4 ${isSaved ? "fill-blue-700" : ""}`} />
      )}
    </button>
  );
}

