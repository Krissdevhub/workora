import Link from "next/link";
import { FolderGit2, AlertCircle, ArrowLeft, Tag, Layers, CheckCircle2 } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdminPermission } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  await requireAdminPermission("projects:read");
  const adminClient = (await createAdminClient()) as any;

  const { data: categories } = await adminClient
    .from("categories")
    .select("id, name, slug, icon, is_active, created_at")
    .order("name", { ascending: true });

  const activeCount = (categories || []).filter((c: any) => c.is_active !== false).length;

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
            Active service catalog taxonomy, industry classification, and discovery categories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-emerald-400 border border-slate-800 rounded-lg">
            {activeCount} Active of {(categories || []).length} Categories
          </span>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
        {(categories || []).map((cat: any) => (
          <div
            key={cat.id}
            className="p-4 bg-[#0A0E1A] border border-slate-800 rounded-xl hover:border-slate-700/80 transition-all flex items-start justify-between gap-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
                <h3 className="font-semibold text-white text-sm truncate">{cat.name}</h3>
              </div>
              <div className="text-[11px] text-slate-400 font-mono mt-1 pl-5.5">
                /{cat.slug}
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-1 pl-5.5">
                UUID: {cat.id?.slice(0, 8)}...
              </div>
            </div>

            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold flex-shrink-0 ${
                cat.is_active !== false
                  ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                  : "bg-slate-800 text-slate-400 border border-slate-700"
              }`}
            >
              {cat.is_active !== false ? "Active" : "Disabled"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
