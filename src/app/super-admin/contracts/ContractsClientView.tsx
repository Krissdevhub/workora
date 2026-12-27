"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileCheck2,
  Search,
  DollarSign,
  Calendar,
  Layers,
  ShieldCheck,
  Filter,
  Eye,
  ChevronRight,
  ExternalLink,
  Building,
  User,
} from "lucide-react";

interface ContractsClientViewProps {
  initialData: {
    contracts: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function ContractsClientView({ initialData }: ContractsClientViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const totalCommissions = initialData.contracts.reduce(
    (acc: number, c: any) => acc + Number(c.platform_commission_amount || 0),
    0
  );
  const totalVolume = initialData.contracts.reduce(
    (acc: number, c: any) => acc + Number(c.total_amount || 0),
    0
  );
  const activeCount = initialData.contracts.filter((c: any) => c.status === "active").length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    router.push(`/super-admin/contracts?${params.toString()}`);
  };

  const filteredContracts = initialData.contracts.filter((c: any) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      c.title?.toLowerCase().includes(term) ||
      c.id?.toLowerCase().includes(term) ||
      c.client?.company_name?.toLowerCase().includes(term) ||
      c.client?.full_name?.toLowerCase().includes(term) ||
      c.freelancer?.full_name?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
              Legal & Escrow Agreements
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <FileCheck2 className="h-6 w-6 text-blue-400" />
            Contracts Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Oversight of client-freelancer agreements, milestone escrow commitments, and commission records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-blue-400 border border-slate-800 rounded-lg">
            {initialData.total} Total Contracts
          </span>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Total Contract Value</span>
            <DollarSign className="h-4 w-4 text-slate-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-1.5">
            ${totalVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Sum of committed contract amounts</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Platform Commission (5%)</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1.5">
            ${totalCommissions.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Retained platform revenue</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800 col-span-2 md:col-span-1">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Active Agreements</span>
            <Layers className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-blue-400 mt-1.5">
            {activeCount}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Contracts currently in progress</div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-center"
      >
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by contract title, UUID, client or freelancer..."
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
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="disputed">Disputed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Filter className="h-3.5 w-3.5" />
            Apply Filter
          </button>
        </div>
      </form>

      {/* Contracts Table with Fixed Column Alignments */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 min-w-[240px]">Contract Title</th>
                <th className="py-3 px-4 min-w-[160px]">Contract UUID</th>
                <th className="py-3 px-4">Contract Type</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Commission (5%)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Initiated</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {filteredContracts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No contracts recorded in system matching query.
                  </td>
                </tr>
              ) : (
                filteredContracts.map((c: any) => (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/super-admin/contracts/${c.id}`)}
                    className="hover:bg-slate-800/40 cursor-pointer transition-colors group"
                  >
                    {/* 1. Contract Title & Parties */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-white max-w-sm truncate group-hover:text-blue-400 transition-colors">
                        {c.title}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Building className="h-3 w-3 text-slate-500" />
                          {c.client?.company_name || c.client?.full_name || "Client"}
                        </span>
                        <span className="text-slate-600">→</span>
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3 text-slate-500" />
                          {c.freelancer?.full_name || "Freelancer"}
                        </span>
                      </div>
                    </td>

                    {/* 2. Contract UUID */}
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      <span className="px-1.5 py-0.5 rounded bg-[#070B14] border border-slate-800 text-slate-300 font-mono">
                        {c.id.slice(0, 8)}...{c.id.slice(-4)}
                      </span>
                    </td>

                    {/* 3. Contract Type */}
                    <td className="py-3 px-4 font-mono uppercase text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-slate-800/60 text-slate-300 border border-slate-700/60">
                        {c.project_type || "fixed"}
                      </span>
                    </td>

                    {/* 4. Total Amount */}
                    <td className="py-3 px-4 font-mono font-medium text-emerald-400 whitespace-nowrap">
                      ${Number(c.total_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {c.currency}
                    </td>

                    {/* 5. Commission */}
                    <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                      ${Number(c.platform_commission_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* 6. Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                          c.status === "active"
                            ? "bg-blue-950/60 text-blue-300 border border-blue-800"
                            : c.status === "completed"
                            ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                            : c.status === "disputed"
                            ? "bg-rose-950/60 text-rose-300 border border-rose-800"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>

                    {/* 7. Initiated Date */}
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>

                    {/* 8. Action: Inspect Button */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Link
                        href={`/super-admin/contracts/${c.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 font-medium text-[11px] transition-colors"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Inspect</span>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination if applicable */}
        {initialData.totalPages > 1 && (
          <div className="p-3.5 bg-[#070B14] border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div className="font-mono text-[11px]">
              Page {initialData.page} of {initialData.totalPages} ({initialData.total} entries)
            </div>
            <div className="flex items-center gap-2">
              {initialData.page > 1 && (
                <Link
                  href={`/super-admin/contracts?${new URLSearchParams({
                    page: String(initialData.page - 1),
                    ...(search ? { search } : {}),
                    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
                  }).toString()}`}
                  className="px-3 py-1 bg-slate-800 rounded hover:bg-slate-700 text-slate-300 font-mono text-xs border border-slate-700"
                >
                  Previous
                </Link>
              )}
              {initialData.page < initialData.totalPages && (
                <Link
                  href={`/super-admin/contracts?${new URLSearchParams({
                    page: String(initialData.page + 1),
                    ...(search ? { search } : {}),
                    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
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
    </div>
  );
}

