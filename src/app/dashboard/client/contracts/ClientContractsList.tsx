"use client";

import { useState } from "react";
import Link from "next/link";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  FileCheck2,
  Search,
  Filter,
  DollarSign,
  Calendar,
  User,
  MessageSquare,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";

export interface ContractItem {
  id: string;
  project_id: string;
  proposal_id?: string;
  client_id: string;
  freelancer_id: string;
  title: string;
  description?: string;
  project_type: string;
  total_amount: number;
  currency: string;
  platform_commission_rate: number;
  platform_commission_amount: number;
  freelancer_amount: number;
  status: "pending" | "active" | "completed" | "cancelled" | "disputed";
  start_date?: string;
  end_date?: string;
  completed_at?: string;
  created_at: string;
  project?: {
    id: string;
    title: string;
  };
  freelancer?: {
    id: string;
    user_id: string;
    full_name: string;
    avatar_url?: string;
    professional_headline?: string;
    rating?: number;
    profile_url_slug?: string;
  };
  milestones?: {
    id: string;
    status: string;
    amount: number;
  }[];
}

interface ClientContractsListProps {
  initialContracts: ContractItem[];
}

export default function ClientContractsList({
  initialContracts,
}: ClientContractsListProps) {
  const { formatCurrency } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredContracts = initialContracts.filter((contract) => {
    const matchesSearch =
      contract.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contract.freelancer?.full_name
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      contract.project?.title?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || contract.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            Completed
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pending
          </span>
        );
      case "disputed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <AlertCircle className="w-3.5 h-3.5 text-purple-600" />
            In Dispute
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-700 border border-gray-200">
            {status}
          </span>
        );
    }
  };

  const totalValue = initialContracts.reduce(
    (acc, c) => acc + Number(c.total_amount || 0),
    0
  );
  const activeCount = initialContracts.filter((c) => c.status === "active").length;
  const completedCount = initialContracts.filter(
    (c) => c.status === "completed"
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Stats Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total Contracts
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-gray-900">
              {initialContracts.length}
            </span>
            <FileCheck2 className="w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Active Engagements
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-emerald-600">
              {activeCount}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700">
              Live
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Completed Projects
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-blue-600">
              {completedCount}
            </span>
            <CheckCircle2 className="w-5 h-5 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total Contracted Value
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-gray-900">
              {formatCurrency(totalValue, { fromCurrency: "USD" })}
            </span>
            <DollarSign className="w-5 h-5 text-gray-400" />
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, freelancer, project..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B3A6B] focus:border-transparent transition-all"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <span className="text-xs font-medium text-gray-500 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {[
            { key: "all", label: "All", count: initialContracts.length },
            { key: "active", label: "Active", count: activeCount },
            { key: "completed", label: "Completed", count: completedCount },
            {
              key: "pending",
              label: "Pending",
              count: initialContracts.filter((c) => c.status === "pending").length,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.key
                  ? "bg-[#1B3A6B] text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {/* Contracts List */}
      {filteredContracts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto mb-4">
            <FileCheck2 className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No contracts found
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            {searchQuery || statusFilter !== "all"
              ? "No contracts match your current filters. Try resetting search."
              : "When you accept proposals or directly hire talent, active contracts and payment milestones will appear here."}
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/dashboard/client/projects"
              className="px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-sm font-medium hover:bg-[#152e55] transition-colors"
            >
              View My Projects
            </Link>
            <Link
              href="/freelancers"
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Find Talent
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredContracts.map((contract) => {
            const milestones = contract.milestones || [];
            const approvedMilestones = milestones.filter(
              (m) => m.status === "approved"
            ).length;

            return (
              <div
                key={contract.id}
                className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:border-gray-300 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                {/* Left Section: Details & Freelancer */}
                <div className="space-y-4 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs text-gray-400 font-medium">
                      #{contract.id.slice(0, 8)}
                    </span>
                    {getStatusBadge(contract.status)}
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium capitalize">
                      {contract.project_type} Price
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-900 hover:text-[#1B3A6B] transition-colors">
                      <Link href={`/dashboard/client/contracts/${contract.id}`}>
                        {contract.title}
                      </Link>
                    </h3>
                    {contract.project && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        Project:{" "}
                        <Link
                          href={`/dashboard/client/projects/${contract.project.id}`}
                          className="text-[#1B3A6B] hover:underline font-medium inline-flex items-center gap-0.5"
                        >
                          {contract.project.title}
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </p>
                    )}
                  </div>

                  {/* Freelancer Profile summary */}
                  {contract.freelancer && (
                    <div className="flex items-center gap-3 pt-1">
                      <div className="w-10 h-10 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center text-[#1B3A6B] font-bold text-sm shrink-0">
                        {contract.freelancer.avatar_url ? (
                          <img
                            src={contract.freelancer.avatar_url}
                            alt={contract.freelancer.full_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          contract.freelancer.full_name?.charAt(0) || "F"
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-900">
                            {contract.freelancer.full_name}
                          </span>
                          {contract.freelancer.rating && (
                            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded">
                              ★ {Number(contract.freelancer.rating).toFixed(1)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-1">
                          {contract.freelancer.professional_headline || "Verified Talent"}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Milestones count */}
                  {milestones.length > 0 && (
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <div className="w-32 bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all"
                          style={{
                            width: `${
                              milestones.length > 0
                                ? (approvedMilestones / milestones.length) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                      <span>
                        {approvedMilestones} of {milestones.length} milestones approved
                      </span>
                    </div>
                  )}
                </div>

                {/* Right Section: Financials & CTAs */}
                <div className="lg:border-l lg:border-gray-100 lg:pl-6 flex flex-col justify-between items-start lg:items-end gap-4 min-w-[240px]">
                  <div className="lg:text-right">
                    <p className="text-xs text-gray-500">Total Contract Value</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(contract.total_amount, {
                        fromCurrency: contract.currency || "USD",
                        showOriginal: true,
                      })}
                    </p>
                    <div className="text-[11px] text-gray-400 mt-0.5 space-y-0.5">
                      <p>
                        Fee ({(Number(contract.platform_commission_rate || 0.05) * 100).toFixed(0)}%):{" "}
                        {formatCurrency(contract.platform_commission_amount || 0, {
                          fromCurrency: contract.currency || "USD",
                        })}
                      </p>
                      <p className="text-emerald-700 font-medium">
                        Freelancer payout:{" "}
                        {formatCurrency(contract.freelancer_amount || 0, {
                          fromCurrency: contract.currency || "USD",
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full lg:w-auto">
                    <Link
                      href={`/dashboard/client/contracts/${contract.id}`}
                      className="flex-1 lg:flex-none px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-sm font-semibold hover:bg-[#152e55] transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      View Details
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    {contract.freelancer?.user_id && (
                      <Link
                        href={`/dashboard/client/messages`}
                        className="p-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-colors"
                        title="Message Freelancer"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

