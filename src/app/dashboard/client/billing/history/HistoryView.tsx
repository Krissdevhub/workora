"use client";

import { useState } from "react";
import Link from "next/link";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  Search,
  Filter,
  DollarSign,
  Download,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronLeft,
  Receipt,
  FileCheck2,
} from "lucide-react";

export interface TransactionRecord {
  id: string;
  reference_id: string;
  type: string;
  status: string;
  amount: number;
  currency: string;
  description: string;
  created_at: string;
  contract_id?: string;
  milestone_id?: string;
  contract?: {
    id: string;
    title: string;
  };
}

interface HistoryViewProps {
  initialTransactions: TransactionRecord[];
}

export default function HistoryView({ initialTransactions }: HistoryViewProps) {
  const { formatCurrency } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = initialTransactions.filter((tx) => {
    const matchesSearch =
      tx.reference_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.contract?.title?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" || tx.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  function formatTransactionDate(dateVal?: string | Date | null): string {
    if (!dateVal) return new Date().toISOString().split("T")[0];
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return new Date().toISOString().split("T")[0];
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    } catch {
      return new Date().toISOString().split("T")[0];
    }
  }

  const exportCSV = () => {
    if (filtered.length === 0) return;
    const headers = [
      "Reference ID",
      "Date",
      "Description",
      "Contract",
      "Amount",
      "Currency",
      "Status",
    ];
    const rows = filtered.map((tx) => [
      tx.reference_id,
      formatTransactionDate(tx.created_at),
      `"${tx.description?.replace(/"/g, '""') || ""}"`,
      `"${tx.contract?.title?.replace(/"/g, '""') || ""}"`,
      tx.amount,
      tx.currency,
      tx.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `workora_transactions_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalFilteredValue = filtered.reduce(
    (acc, tx) => acc + Number(tx.amount || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by reference ID, description, contract..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {["all", "completed", "pending"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                  statusFilter === st
                    ? "bg-[#1B3A6B] text-white shadow-sm"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            onClick={exportCSV}
            disabled={filtered.length === 0}
            className="px-3.5 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Line */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <span>Showing {filtered.length} transaction entries</span>
        <span className="font-semibold text-gray-900">
          Filtered Total: {formatCurrency(totalFilteredValue, { fromCurrency: "USD" })}
        </span>
      </div>

      {/* Transactions Table */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto mb-4">
            <Receipt className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No transaction records found
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            All releases, escrow payments, and refunds will be systematically recorded here.
          </p>
          <Link
            href="/dashboard/client/billing"
            className="px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-sm font-medium hover:bg-[#152e55]"
          >
            Back to Billing
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Reference</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Contract</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#1B3A6B]">
                      {tx.reference_id}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-gray-900">
                      {tx.description}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">
                      {tx.contract ? (
                        <Link
                          href={`/dashboard/client/contracts/${tx.contract.id}`}
                          className="text-[#1B3A6B] hover:underline font-medium"
                        >
                          {tx.contract.title}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 whitespace-nowrap">
                      {formatCurrency(tx.amount, {
                        fromCurrency: tx.currency || "USD",
                        showOriginal: true,
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

