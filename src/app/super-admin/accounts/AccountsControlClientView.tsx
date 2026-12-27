"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldAlert,
  Search,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Ban,
  UserCheck,
  CreditCard,
  Users,
  Shield,
  Activity,
  Eye,
  Clock,
} from "lucide-react";
import { applyAccountControlAction } from "@/app/actions/super-admin";

interface AccountsControlClientViewProps {
  initialUsers: any[];
  restrictions: any[];
  profileMap?: Record<string, { type: "client" | "freelancer"; profileId: string }>;
}

export function AccountsControlClientView({
  initialUsers,
  restrictions,
  profileMap = {},
}: AccountsControlClientViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [selectedAction, setSelectedAction] = useState<
    "suspend" | "ban" | "reactivate" | "approve_activate" | "freeze_payouts" | "unfreeze_payouts" | null
  >(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const filteredUsers = initialUsers.filter((u) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      u.email?.toLowerCase().includes(q) ||
      u.id?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q);
    const status = u.profile_status || "incomplete";
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "restricted"
        ? status === "suspended" || status === "banned"
        : status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const isPayoutFrozen = (userId: string) => {
    const key = `restriction:payout_freeze:${userId}`;
    const setting = restrictions.find((r) => r.key === key);
    return setting?.value === "frozen";
  };

  const totalUsers = initialUsers.length;
  const activeCount = initialUsers.filter((u) => u.profile_status === "active").length;
  const pendingCount = initialUsers.filter(
    (u) => u.profile_status === "pending_verification" || u.profile_status === "incomplete"
  ).length;
  const restrictedCount = initialUsers.filter(
    (u) => u.profile_status === "suspended" || u.profile_status === "banned"
  ).length;
  const frozenCount = initialUsers.filter((u) => isPayoutFrozen(u.id)).length;

  const handleExecute = async () => {
    if (!selectedUser || !selectedAction) return;
    if (!reason || reason.trim().length < 5) {
      setErrorMsg("Regulatory compliance mandates a justification reason of at least 5 characters.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res: any = await applyAccountControlAction(selectedUser.id, selectedAction, reason);
      const emailNote = res?.emailDelivery?.sent
        ? " Confirmation email sent."
        : res?.emailDelivery?.skippedReason
        ? ` Email skipped (${res.emailDelivery.skippedReason}).`
        : "";
      setSuccessMsg(
        `Action ${selectedAction.toUpperCase().replace(/_/g, " ")} committed successfully for ${selectedUser.email}.${emailNote}`
      );
      setSelectedUser(null);
      setSelectedAction(null);
      setReason("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Execution failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20 font-medium">
              Intervention Controls
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <ShieldAlert className="h-6 w-6 text-rose-500" />
            Account Control Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Emergency interventions, suspension enforcement, security quarantine, and payout freeze controls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-400 px-3 py-1.5 rounded-lg bg-[#0F172A] border border-slate-800">
            {filteredUsers.length} of {totalUsers} accounts shown
          </span>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Total Accounts</span>
            <Users className="h-4 w-4 text-slate-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-1.5">{totalUsers}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Database users in roster</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Active Accounts</span>
            <CheckCircle className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1.5">{activeCount}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {pendingCount} pending review / incomplete
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Restricted / Banned</span>
            <Ban className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-400 mt-1.5">{restrictedCount}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Suspended or blocked access</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Payouts Frozen</span>
            <Lock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1.5">{frozenCount}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Custody security freeze</div>
        </div>
      </div>

      {/* Success notification */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Search Input & Status Filter Bar */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search accounts by email address, Supabase UUID, or account role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500 text-white placeholder-slate-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Standings</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="active">Active</option>
          <option value="incomplete">Incomplete</option>
          <option value="restricted">Suspended / Banned</option>
        </select>
      </div>

      {/* Accounts Directory Table */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">User Account</th>
                <th className="py-3 px-4">Marketplace Role</th>
                <th className="py-3 px-4">Profile Standing</th>
                <th className="py-3 px-4">Payout Standing</th>
                <th className="py-3 px-4">Registered Date</th>
                <th className="py-3 px-4 text-right">Interventions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No matching accounts found for query.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const status = u.profile_status || "incomplete";
                  const isSuspended = status === "suspended";
                  const isBanned = status === "banned";
                  const isPending = status === "pending_verification";
                  const isIncomplete = status === "incomplete";
                  const frozen = isPayoutFrozen(u.id);
                  const profileRef = profileMap[u.id];

                  return (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">{u.email}</div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">{u.id}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono uppercase text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800/60 text-slate-300 border border-slate-700/60">
                          {u.role || "UNASSIGNED"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                            isBanned
                              ? "bg-rose-950/70 text-rose-300 border border-rose-800"
                              : isSuspended
                              ? "bg-rose-950/50 text-rose-300 border border-rose-800/80"
                              : isPending
                              ? "bg-amber-950/60 text-amber-300 border border-amber-800"
                              : isIncomplete
                              ? "bg-slate-800 text-slate-300 border border-slate-700"
                              : "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                          }`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {frozen ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-rose-950/50 text-rose-300 border border-rose-800/60">
                            <Lock className="h-3 w-3" /> Payouts Frozen
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono text-slate-400">
                            <CheckCircle className="h-3 w-3 text-emerald-400" /> Operational
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {profileRef && (
                            <Link
                              href={
                                profileRef.type === "client"
                                  ? `/super-admin/clients/${profileRef.profileId}`
                                  : `/super-admin/freelancers/${profileRef.profileId}`
                              }
                              className="px-2 py-1 bg-[#070B14] hover:bg-slate-800 text-slate-300 border border-slate-700 rounded text-[11px] font-mono inline-flex items-center gap-1 transition-colors"
                            >
                              <Eye className="h-3 w-3" />
                              Inspect
                            </Link>
                          )}

                          {(isPending || isIncomplete) && (
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setSelectedAction("approve_activate");
                                setReason("");
                              }}
                              className="px-2.5 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 rounded text-[11px] font-semibold transition-colors"
                            >
                              Approve &amp; Activate
                            </button>
                          )}

                          {isSuspended || isBanned ? (
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setSelectedAction("reactivate");
                                setReason("");
                              }}
                              className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-[11px] font-medium transition-colors"
                            >
                              Reactivate
                            </button>
                          ) : (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedUser(u);
                                  setSelectedAction("suspend");
                                  setReason("");
                                }}
                                className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded text-[11px] font-medium transition-colors"
                              >
                                Suspend
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedUser(u);
                                  setSelectedAction("ban");
                                  setReason("");
                                }}
                                className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded text-[11px] font-medium transition-colors"
                              >
                                Ban
                              </button>
                            </>
                          )}

                          {frozen ? (
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setSelectedAction("unfreeze_payouts");
                                setReason("");
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded text-[11px] font-medium transition-colors"
                            >
                              Unfreeze Payouts
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedUser(u);
                                setSelectedAction("freeze_payouts");
                                setReason("");
                              }}
                              className="px-2.5 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded text-[11px] font-medium transition-colors"
                            >
                              Freeze Payouts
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
      </div>

      {/* Intervention Confirmation Modal */}
      {selectedUser && selectedAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg border ${
                  selectedAction === "ban" || selectedAction === "suspend"
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                    : "bg-blue-500/10 border-blue-500/30 text-blue-400"
                }`}
              >
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">
                  Execute Account Intervention
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedUser.email}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase font-semibold text-slate-300">
                Action: <span className="text-rose-400">{selectedAction.replace("_", " ")}</span>
              </div>
              <label className="block text-xs text-slate-400">
                Mandatory justification note for immutable audit trail & compliance:
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="State the factual basis for this privileged account intervention..."
                className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500 text-white placeholder-slate-600"
              />
              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setSelectedUser(null);
                  setSelectedAction(null);
                }}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecute}
                disabled={isSubmitting}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors ${
                  selectedAction === "ban" || selectedAction === "suspend"
                    ? "bg-rose-600 hover:bg-rose-500"
                    : "bg-blue-600 hover:bg-blue-500"
                }`}
              >
                {isSubmitting ? "Executing..." : "Confirm & Commit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
