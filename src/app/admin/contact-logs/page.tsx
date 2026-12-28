import Link from "next/link";
import {
  Lock,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  UserX,
} from "lucide-react";
import { getContactMaskingAuditLogs } from "@/app/actions/admin";

export const metadata = {
  title: "Contact Masking & Safe Communication Logs | WEYVORA Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminContactLogsPage() {
  const { logs = [] } = await getContactMaskingAuditLogs();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <Lock className="h-6 w-6 text-red-600" />
            Contact Information Masking &amp; Circumvention Logs
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Real-time server-side redactions of email addresses, phone numbers, WhatsApp, Telegram, and external video meeting links.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/anti-circumvention"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Policy Document
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-gray-500 block mb-1">
            Total Flagged Events
          </span>
          <span className="text-2xl font-bold text-gray-900">
            {logs.length}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            Logged in security audit ledger
          </span>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-red-700 block mb-1">
            Automated Redactions
          </span>
          <span className="text-2xl font-bold text-red-700">
            {logs.filter((l: any) => l.type === "contact_masking_audit").length}
          </span>
          <span className="text-[11px] text-red-600 block mt-1">
            Content replaced with *** before delivery
          </span>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/30 p-5 shadow-xs">
          <span className="text-[11px] font-medium text-amber-700 block mb-1">
            Abuse Reports Filed
          </span>
          <span className="text-2xl font-bold text-amber-700">
            {logs.filter((l: any) => l.type === "abuse_report").length}
          </span>
          <span className="text-[11px] text-amber-600 block mt-1">
            Reported by counterparty in messaging
          </span>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-red-600" />
              Circumvention Audit Ledger ({logs.length} Events)
            </h2>
            <p className="text-xs text-gray-400">
              Immutable ledger entries documenting detected contact channels and user actions
            </p>
          </div>
          <span className="badge badge-gray text-[10px]">Security Ledger</span>
        </div>

        {logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-400">
            <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2 opacity-60" />
            No contact masking violations recorded yet. Marketplace communications are compliant.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-gray-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-5 font-semibold">Reference</th>
                  <th className="py-3 px-4 font-semibold">Event Type</th>
                  <th className="py-3 px-4 font-semibold">Detected Violations</th>
                  <th className="py-3 px-4 font-semibold">Sender User ID</th>
                  <th className="py-3 px-5 font-semibold text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log: any) => {
                  const meta = log.metadata || {};
                  const detected = meta.detected_types || [];

                  return (
                    <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-5 font-mono text-[11px] text-gray-500">
                        {log.reference_id}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`badge text-[10px] font-bold ${
                            log.type === "contact_masking_audit"
                              ? "badge-red"
                              : "badge-yellow"
                          }`}
                        >
                          {log.type === "contact_masking_audit"
                            ? "MASKED_CONTENT"
                            : "ABUSE_REPORT"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-gray-700">
                        {detected.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {detected.map((d: string, idx: number) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-800"
                              >
                                {d}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-500 text-[11px]">
                            {log.description}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-gray-500">
                        {log.from_user_id || "Anonymous"}
                      </td>

                      <td className="py-3 px-5 text-right text-gray-400 text-[11px]">
                        {new Date(log.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

