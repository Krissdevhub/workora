"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Layers,
  Tag,
  Plus,
  CheckCircle,
  AlertTriangle,
  Power,
} from "lucide-react";
import {
  createAdminCategory,
  toggleAdminCategoryStatus,
} from "@/app/actions/super-admin";

interface ServicesClientViewProps {
  categories: any[];
}

export function ServicesClientView({ categories }: ServicesClientViewProps) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const activeCount = categories.filter((c) => c.is_active !== false).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await createAdminCategory(newName.trim());
      setSuccessMsg(`Category "${newName.trim()}" created and published.`);
      setNewName("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create category");
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (cat: any) => {
    setTogglingId(cat.id);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const nextActive = cat.is_active === false;
      await toggleAdminCategoryStatus(cat.id, nextActive);
      setSuccessMsg(
        `Category "${cat.name}" is now ${nextActive ? "ACTIVE" : "DISABLED"}.`
      );
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update category status");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
              Taxonomy Governance
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Layers className="h-6 w-6 text-blue-400" />
            Marketplace Service Categories
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Live database service catalog taxonomy, category visibility switches, and additions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-emerald-400 border border-slate-800 rounded-lg">
            {activeCount} Active of {categories.length} Categories
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800 text-xs font-medium text-rose-300 flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Add Category Bar */}
      <form
        onSubmit={handleCreate}
        className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row gap-2.5 items-center"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add new marketplace service category (e.g. Cybersecurity Audits)..."
          className="flex-1 w-full px-3.5 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={creating || !newName.trim()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          {creating ? "Adding..." : "Add Category"}
        </button>
      </form>

      {/* Categories Grid */}
      {categories.length === 0 ? (
        <div className="p-10 text-center bg-[#0A0E1A] border border-slate-800 rounded-xl text-xs text-slate-400">
          No categories found in Supabase.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {categories.map((cat) => {
            const isActive = cat.is_active !== false;
            return (
              <div
                key={cat.id}
                className="p-4 bg-[#0A0E1A] border border-slate-800 rounded-xl hover:border-slate-700/80 transition-all flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
                    <h3 className="font-semibold text-white text-sm truncate">
                      {cat.name}
                    </h3>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-1 pl-5.5">
                    /{cat.slug}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1 pl-5.5">
                    UUID: {cat.id?.slice(0, 8)}...
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                      isActive
                        ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                    }`}
                  >
                    {isActive ? "Active" : "Disabled"}
                  </span>

                  <button
                    type="button"
                    disabled={togglingId === cat.id}
                    onClick={() => handleToggle(cat)}
                    className="px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded text-[10px] font-mono flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Power className="h-3 w-3" />
                    {togglingId === cat.id
                      ? "Saving..."
                      : isActive
                      ? "Disable"
                      : "Enable"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
