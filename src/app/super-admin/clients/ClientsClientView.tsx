"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  CheckCircle,
  XCircle,
  Clock,
  ShieldAlert,
  BadgeCheck,
  Building,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  SlidersHorizontal,
} from "lucide-react";
import { updateClientAccountStatus, verifyClientBusinessStatus } from "@/app/actions/super-admin";

interface ClientsClientViewProps {
  initialData: {
    clients: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function ClientsClientView({ initialData }: ClientsClientViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [verificationFilter, setVerificationFilter] = useState("all");

  // Moderation Modal state
  const [targetClient, setTargetClient] = useState<any | null>(null);
  const [actionType, setActionType] = useState<"suspend" | "reactivate" | "verify" | "reject_verify" | null>(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (verificationFilter !== "all") params.set("verification", verificationFilter);
    router.push(`/super-admin/clients?${params.toString()}`);
  };

  const handleExecuteAction = async () => {
    if (!targetClient || !actionType) return;
    if (!reason || reason.trim().length < 5) {
      setErrorMsg("A justification reason (at least 5 characters) is required for audit compliance.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      if (actionType === "suspend") {
        await updateClientAccountStatus(targetClient.user.id, "suspended", reason);
      } else if (actionType === "reactivate") {
        await updateClientAccountStatus(targetClient.user.id, "active", reason);
      } else if (actionType === "verify") {
        await verifyClientBusinessStatus(targetClient.id, "verified", reason);
      } else if (actionType === "reject_verify") {
        await verifyClientBusinessStatus(targetClient.id, "rejected", reason);
      }

      setTargetClient(null);
      setActionType(null);
      setReason("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to execute action");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1E293B]">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-0.5">
            Directory & Corporate Custody
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Client Accounts Directory
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-medium px-3 py-1 bg-[#0F172A] text-slate-300 border border-[#1E293B] rounded-md">
            {initialData.total} Registered Clients
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-3 flex flex-col md:flex-row gap-2.5 items-center justify-between"
      >
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by client name, company, or industry..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-[#070B14] border border-[#1E293B] rounded-md text-xs focus:outline-none focus:border-blue-500 text-slate-100 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#070B14] border border-[#1E293B] rounded-md text-xs py-1.5 px-2.5 focus:outline-none text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending_verification">Pending Review</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
            <option value="incomplete">Incomplete</option>
          </select>

          <select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className="bg-[#070B14] border border-[#1E293B] rounded-md text-xs py-1.5 px-2.5 focus:outline-none text-slate-200"
          >
            <option value="all">All Verifications</option>
            <option value="verified">Verified Business</option>
            <option value="pending">Pending KYC</option>
            <option value="rejected">Rejected</option>
            <option value="unverified">Unverified</option>
          </select>

          <button
            type="submit"
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-xs font-semibold transition-colors"
          >
            Filter
          </button>
        </div>
      </form>

      {/* Clients Table */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0E1A] border-b border-[#1E293B] text-slate-400 font-mono uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3.5">Client / Organization</th>
                <th className="py-2.5 px-3.5">Status</th>
                <th className="py-2.5 px-3.5">Business KYC</th>
                <th className="py-2.5 px-3.5 text-right">Projects</th>
                <th className="py-2.5 px-3.5 text-right">Settled Spend</th>
                <th className="py-2.5 px-3.5">Registered</th>
                <th className="py-2.5 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] text-slate-300">
              {initialData.clients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-mono">
                    No client accounts match the criteria.
                  </td>
                </tr>
              ) : (
                initialData.clients.map((client) => {
                  const accountStatus = client.user?.profile_status || "incomplete";
                  const isSuspended = accountStatus === "suspended" || accountStatus === "banned";
                  const isPendingReview = accountStatus === "pending_verification";
                  const isVerified = client.business_verification_status === "verified";

                  return (
                    <tr key={client.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-3.5">
                        <div className="font-semibold text-white">
                          {client.full_name || "Unnamed Client"}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Building className="h-3 w-3 text-slate-400" />
                          <span>{client.company_name || "Independent"}</span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-400">{client.user?.email}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3.5">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono uppercase ${
                            isSuspended
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              : isPendingReview
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : accountStatus === "incomplete"
                              ? "bg-slate-800 text-slate-300 border border-slate-700"
                              : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          }`}
                        >
                          {accountStatus}
                        </span>
                      </td>

                      <td className="py-2.5 px-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono ${
                            isVerified
                              ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                              : client.business_verification_status === "pending"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : "bg-slate-800 text-slate-400 border border-slate-700"
                          }`}
                        >
                          {isVerified ? (
                            <>
                              <BadgeCheck className="h-3 w-3" /> VERIFIED
                            </>
                          ) : client.business_verification_status === "pending" ? (
                            <>
                              <Clock className="h-3 w-3" /> PENDING
                            </>
                          ) : (
                            "UNVERIFIED"
                          )}
                        </span>
                      </td>

                      <td className="py-2.5 px-3.5 text-right font-mono font-medium text-slate-200">
                        {client.total_projects_posted}
                      </td>

                      <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-emerald-400">
                        ${Number(client.total_spent || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-2.5 px-3.5 text-slate-400 font-mono text-[11px]">
                        {new Date(client.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-2.5 px-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/super-admin/clients/${client.id}`}
                            className="px-2 py-1 bg-[#070B14] hover:bg-slate-800 text-slate-300 border border-[#1E293B] hover:border-slate-600 rounded text-[11px] font-mono transition-colors"
                          >
                            Inspect
                          </Link>

                          {(!isVerified || isPendingReview) && (
                            <button
                              onClick={() => {
                                setTargetClient(client);
                                setActionType("verify");
                                setReason("");
                              }}
                              className="px-2 py-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 rounded text-[11px] font-mono transition-colors"
                            >
                              Approve
                            </button>
                          )}

                          {isSuspended ? (
                            <button
                              onClick={() => {
                                setTargetClient(client);
                                setActionType("reactivate");
                                setReason("");
                              }}
                              className="px-2 py-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 rounded text-[11px] font-mono transition-colors"
                            >
                              Reactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setTargetClient(client);
                                setActionType("suspend");
                                setReason("");
                              }}
                              className="px-2 py-1 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 rounded text-[11px] font-mono transition-colors"
                            >
                              Suspend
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

        {/* Pagination */}
        {initialData.totalPages > 1 && (
          <div className="p-3 border-t border-[#1E293B] bg-[#0A0E1A] flex items-center justify-between text-xs text-slate-400 font-mono">
            <div>
              Page {initialData.page} of {initialData.totalPages}
            </div>
            <div className="flex items-center gap-1.5">
              {initialData.page > 1 && (
                <Link
                  href={`/super-admin/clients?${new URLSearchParams({
                    page: String(initialData.page - 1),
                    ...(search ? { search } : {}),
                    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
                    ...(verificationFilter !== "all" ? { verification: verificationFilter } : {}),
                  }).toString()}`}
                  className="px-2.5 py-1 bg-[#0F172A] border border-[#1E293B] hover:bg-slate-800 rounded text-slate-300"
                >
                  Previous
                </Link>
              )}
              {initialData.page < initialData.totalPages && (
                <Link
                  href={`/super-admin/clients?${new URLSearchParams({
                    page: String(initialData.page + 1),
                    ...(search ? { search } : {}),
                    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
                    ...(verificationFilter !== "all" ? { verification: verificationFilter } : {}),
                  }).toString()}`}
                  className="px-2.5 py-1 bg-[#0F172A] border border-[#1E293B] hover:bg-slate-800 rounded text-slate-300"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Moderation Confirmation Modal */}
      {targetClient && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-5 max-w-md w-full shadow-2xl space-y-3.5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-[#1E293B]">
              <ShieldAlert className="h-5 w-5 text-rose-400" />
              <div>
                <h3 className="font-bold text-white text-sm">
                  Confirm Administrative Intervention
                </h3>
                <p className="text-[11px] font-mono text-slate-400">
                  Target: {targetClient.full_name} ({targetClient.user?.email})
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400">Action: </span>
                <span className="font-mono font-bold uppercase text-blue-400">
                  {actionType.replace("_", " ")}
                </span>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Mandatory Compliance Justification:
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Detail the factual or regulatory basis for this action..."
                  className="w-full p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md focus:border-blue-500 text-slate-100 placeholder:text-slate-400"
                />
              </div>

              {errorMsg && <p className="text-rose-400 text-[11px]">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E293B]">
              <button
                type="button"
                onClick={() => {
                  setTargetClient(null);
                  setActionType(null);
                }}
                disabled={isSubmitting}
                className="px-3 py-1.5 rounded-md text-xs font-mono text-slate-300 hover:bg-slate-800 border border-[#1E293B]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteAction}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-md text-xs font-mono font-semibold text-white bg-blue-600 hover:bg-blue-500"
              >
                {isSubmitting ? "Committing..." : "Commit Action"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
