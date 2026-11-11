"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserCheck,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Key,
  Shield,
  Lock,
} from "lucide-react";
import { updateAdminUserRole } from "@/app/actions/super-admin";
import { AdminRole, ROLE_PERMISSIONS } from "@/lib/admin/types";

interface AdminsClientViewProps {
  admins: any[];
}

export function AdminsClientView({ admins }: AdminsClientViewProps) {
  const router = useRouter();
  const [targetAdmin, setTargetAdmin] = useState<any | null>(null);
  const [selectedRole, setSelectedRole] = useState<AdminRole>("ADMIN");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleUpdateRole = async () => {
    if (!targetAdmin) return;
    if (!notes || notes.trim().length < 5) {
      setErrorMsg("Security compliance requires a justification note of at least 5 characters.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await updateAdminUserRole(targetAdmin.id, selectedRole, notes);
      setSuccessMsg(`Role for ${targetAdmin.email} successfully updated to ${selectedRole}.`);
      setTargetAdmin(null);
      setNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update role");
    } finally {
      setIsSubmitting(false);
    }
  };

  const rolesList: AdminRole[] = [
    "SUPER_ADMIN",
    "ADMIN",
    "FINANCE_ADMIN",
    "MODERATOR",
    "SUPPORT_AGENT",
    "VERIFICATION_REVIEWER",
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
              Access Governance
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <UserCheck className="h-6 w-6 text-blue-400" />
            Administrator Roster & RBAC Permissions
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Role-Based Access Control matrix, privilege elevation, and administrator team governance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-blue-400 border border-slate-800 rounded-lg">
            {admins.length} Authorized Admins
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Admins Table */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-3.5 bg-[#070B14] border-b border-slate-800 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Authorized Administrator Accounts ({admins.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Admin Account</th>
                <th className="py-3 px-4">Assigned Role</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Role Management</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    No administrator accounts found.
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-white font-mono">{admin.email}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">{admin.id}</div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-blue-950/60 text-blue-300 border border-blue-800">
                        <Shield className="h-3 w-3 text-blue-400" />
                        {admin.assignedRole}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-800">
                        {admin.profile_status || "Active"}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(admin.created_at).toLocaleDateString()}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setTargetAdmin(admin);
                          setSelectedRole(admin.assignedRole as AdminRole);
                          setNotes("");
                        }}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-medium text-[11px] transition-colors"
                      >
                        Change Role
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RBAC Role & Permission Matrix Reference */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5">
        <h2 className="text-xs font-semibold text-white uppercase tracking-wider mb-1 flex items-center gap-2 font-mono text-[11px]">
          <Key className="h-4 w-4 text-amber-400" />
          Enterprise Role-Permission Matrix (Hardened)
        </h2>
        <p className="text-xs text-slate-400 mb-4">
          Capabilities enforce strict separation of duties across financial, moderation, and governance tiers.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {rolesList.map((role) => (
            <div
              key={role}
              className="p-3 bg-[#070B14] border border-slate-800 rounded-lg space-y-1.5"
            >
              <div className="font-bold text-blue-400 font-mono text-[11px]">
                {role}
              </div>
              <div className="text-[11px] text-slate-400">
                Granted {ROLE_PERMISSIONS[role].length} permission keys:
              </div>
              <div className="flex flex-wrap gap-1">
                {ROLE_PERMISSIONS[role].slice(0, 6).map((p) => (
                  <span
                    key={p}
                    className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    {p}
                  </span>
                ))}
                {ROLE_PERMISSIONS[role].length > 6 && (
                  <span className="text-[9px] text-slate-500 font-mono">
                    +{ROLE_PERMISSIONS[role].length - 6} more
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Assignment Modal */}
      {targetAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">
              Modify Administrative Role
            </h3>
            <p className="text-xs text-slate-400 font-mono">{targetAdmin.email}</p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">
                  Select RBAC Role:
                </label>
                <select
                  value={selectedRole}
                  onChange={(e: any) => setSelectedRole(e.target.value)}
                  className="w-full p-2 bg-[#070B14] border border-slate-800 rounded-lg font-mono font-bold text-blue-400 focus:outline-none focus:border-blue-500"
                >
                  {rolesList.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Mandatory Security Justification Note:
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="State the authorization or duty-assignment reason..."
                  className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 font-mono"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setTargetAdmin(null)}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateRole}
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                {isSubmitting ? "Committing..." : "Commit Role Assignment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
