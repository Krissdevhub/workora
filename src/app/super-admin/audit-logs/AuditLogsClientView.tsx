"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  History,
  Search,
  Download,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

interface AuditLogsClientViewProps {
  initialData: {
    logs: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function AuditLogsClientView({ initialData }: AuditLogsClientViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    router.push(`/super-admin/audit-logs?${params.toString()}`);
  };

  const exportCSV = () => {
    if (initialData.logs.length === 0) return;
    const headers = ["Timestamp", "Admin Email", "Action", "Resource Type", "Resource ID", "Notes"];
    const rows = initialData.logs.map((l) => [
      l.created_at,
      l.admin?.email || "Unknown",
      l.action,
      l.resource_type,
      l.resource_id || "",
      `"${(l.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `weyvora_admin_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
              Compliance Ledger
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <History className="h-6 w-6 text-blue-400" />
            Immutable Audit Trail & Compliance Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Append-only tamper-resistant record of every privileged intervention, role change, and review moderation.
          </p>
        </div>

        <button
          onClick={exportCSV}
          className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-slate-200 font-medium text-xs transition-colors flex items-center gap-2 border border-slate-800 self-start sm:self-auto"
        >
          <Download className="h-3.5 w-3.5 text-blue-400" />
          Export CSV Ledger
        </button>
      </div>

      {/* Filter and Search Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between"
      >
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search audit trail by action name, resource, or note keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500 text-white placeholder-slate-500"
          />
        </div>

        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors w-full sm:w-auto"
        >
          Search Trail
        </button>
      </form>

      {/* Logs Table */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Admin Operator</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Resource</th>
                <th className="py-3 px-4">Compliance Notes</th>
                <th className="py-3 px-4 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {initialData.logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No audit records found matching search.
                  </td>
                </tr>
              ) : (
                initialData.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-mono text-blue-400 font-medium">
                        {log.admin?.email || log.admin_id}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-mono font-medium text-white">
                      {log.action}
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-300 border border-slate-700">
                        {log.resource_type}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 truncate max-w-sm">
                      {log.notes || <span className="text-slate-500 italic">None</span>}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-[11px] font-medium text-slate-300 inline-flex items-center gap-1 transition-colors"
                      >
                        <Eye className="h-3 w-3" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {initialData.totalPages > 1 && (
          <div className="p-3.5 bg-[#070B14] border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div className="font-mono text-[11px]">
              Page {initialData.page} of {initialData.totalPages} ({initialData.total} entries)
            </div>
            <div className="flex items-center gap-2">
              {initialData.page > 1 && (
                <Link
                  href={`/super-admin/audit-logs?${new URLSearchParams({
                    page: String(initialData.page - 1),
                    ...(search ? { search } : {}),
                  }).toString()}`}
                  className="px-3 py-1 bg-slate-800 rounded hover:bg-slate-700 text-slate-300 font-mono text-xs border border-slate-700"
                >
                  Previous
                </Link>
              )}
              {initialData.page < initialData.totalPages && (
                <Link
                  href={`/super-admin/audit-logs?${new URLSearchParams({
                    page: String(initialData.page + 1),
                    ...(search ? { search } : {}),
                  }).toString()}`}
                  className="px-3 py-1 bg-slate-800 rounded hover:bg-slate-700 text-slate-300 font-mono text-xs border border-slate-700"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* JSON Payload Inspection Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-2xl w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base font-mono">
                  {selectedLog.action}
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  ID: {selectedLog.id} · {new Date(selectedLog.created_at).toISOString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div>
                <div className="font-semibold text-slate-400 mb-1.5 text-[10px] uppercase tracking-wider">
                  Previous State (old_values):
                </div>
                <pre className="p-3 bg-[#070B14] border border-slate-800 text-slate-300 rounded-lg overflow-x-auto max-h-60 text-[11px]">
                  {JSON.stringify(selectedLog.old_values || {}, null, 2)}
                </pre>
              </div>

              <div>
                <div className="font-semibold text-emerald-400 mb-1.5 text-[10px] uppercase tracking-wider">
                  New State (new_values):
                </div>
                <pre className="p-3 bg-[#070B14] border border-slate-800 text-emerald-300 rounded-lg overflow-x-auto max-h-60 text-[11px]">
                  {JSON.stringify(selectedLog.new_values || {}, null, 2)}
                </pre>
              </div>
            </div>

            {selectedLog.notes && (
              <div className="p-3 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono">
                <span className="font-semibold text-slate-400">Compliance Notes: </span>
                <span className="text-slate-300">{selectedLog.notes}</span>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
