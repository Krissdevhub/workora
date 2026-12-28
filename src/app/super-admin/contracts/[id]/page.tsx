import Link from "next/link";
import { notFound } from "next/navigation";
import {
  FileCheck2,
  ArrowLeft,
  Building,
  User,
  DollarSign,
  ShieldCheck,
  Calendar,
  Layers,
  Clock,
  CheckCircle2,
  AlertTriangle,
  BadgeCheck,
  CreditCard,
  FolderGit2,
  ExternalLink,
  Lock,
  ChevronRight,
  FileText,
  History,
} from "lucide-react";
import { getAdminContractDetails } from "@/app/actions/super-admin";

export const dynamic = "force-dynamic";

export default async function AdminContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data;
  try {
    data = await getAdminContractDetails(id);
  } catch (error) {
    console.error("Error fetching contract details:", error);
    notFound();
  }

  const { contract, milestones, transactions, auditLogs, financialBreakdown } = data;

  const client = contract.client;
  const freelancer = contract.freelancer;
  const project = contract.project;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* 1. Back Navigation */}
      <div>
        <Link
          href="/super-admin/contracts"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Contracts Ledger</span>
        </Link>
      </div>

      {/* 2. Contract Header & Identity Card */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                Contract Agreement
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                  contract.status === "active"
                    ? "bg-blue-950/60 text-blue-300 border border-blue-800"
                    : contract.status === "completed"
                    ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                    : contract.status === "disputed"
                    ? "bg-rose-950/60 text-rose-300 border border-rose-800"
                    : "bg-slate-800 text-slate-400 border border-slate-700"
                }`}
              >
                {contract.status}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-300 border border-slate-700">
                {contract.project_type || "fixed"} agreement
              </span>
            </div>

            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              {contract.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-1">
              <div className="flex items-center gap-1 font-mono text-[11px]">
                <span className="text-slate-500">UUID:</span>
                <span className="text-slate-300 select-all">{contract.id}</span>
              </div>
              <span className="text-slate-700">•</span>
              <div className="flex items-center gap-1 text-[11px]">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>Created {new Date(contract.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Quick Project Badge if linked */}
          {project && (
            <div className="p-3 bg-[#070B14] border border-slate-800 rounded-lg max-w-xs w-full sm:w-auto">
              <div className="text-[10px] uppercase font-mono text-slate-500 flex items-center gap-1 mb-1">
                <FolderGit2 className="h-3 w-3 text-blue-400" />
                <span>Linked Marketplace Project</span>
              </div>
              <div className="font-medium text-white text-xs truncate">
                {project.title}
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                Ref: {project.id.slice(0, 8)}...
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. 4-Column Financial Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Total Value</span>
            <DollarSign className="h-4 w-4 text-slate-500" />
          </div>
          <div className="text-xl font-bold font-mono text-white mt-1.5">
            ${financialBreakdown.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {financialBreakdown.currency}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Committed contract gross</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Platform Fee (5%)</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1.5">
            ${financialBreakdown.platformCommission.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">5.00% automated platform retention</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Net Freelancer Payout</span>
            <CreditCard className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-xl font-bold font-mono text-blue-400 mt-1.5">
            ${financialBreakdown.freelancerAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Gross less platform commission</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Escrow In Custody</span>
            <Lock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-400 mt-1.5">
            ${financialBreakdown.activeEscrow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
            ${financialBreakdown.completedPayouts.toFixed(2)} already released
          </div>
        </div>
      </div>

      {/* 4. Contract Parties (Client & Freelancer Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Client Party Card */}
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-blue-400" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 font-mono">
                Client (Hiring Principal)
              </h2>
            </div>
            {client?.id && (
              <Link
                href={`/super-admin/clients/${client.id}`}
                className="text-[11px] text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
              >
                <span>Inspect Profile</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center font-bold text-blue-400 font-mono text-base flex-shrink-0">
              {client?.full_name?.[0] || client?.company_name?.[0] || "C"}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm truncate">
                  {client?.full_name || "Unknown Client"}
                </span>
                {client?.business_verification_status === "verified" && (
                  <span className="flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <BadgeCheck className="h-2.5 w-2.5" /> VERIFIED
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400 font-medium truncate">
                {client?.company_name || "Independent Client"}
              </div>
              <div className="text-xs text-slate-500 font-mono truncate">
                {client?.user?.email || "No email on record"}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-xs font-mono">
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">Client UUID</span>
              <span className="text-slate-300 text-[11px]">{client?.id?.slice(0, 10)}...</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">Country / Timezone</span>
              <span className="text-slate-300 text-[11px]">{client?.country || "Not specified"}</span>
            </div>
          </div>
        </div>

        {/* Freelancer Party Card */}
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-400" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 font-mono">
                Freelancer (Executing Talent)
              </h2>
            </div>
            {freelancer?.id && (
              <Link
                href={`/super-admin/freelancers/${freelancer.id}`}
                className="text-[11px] text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
              >
                <span>Inspect Profile</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-lg bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400 font-mono text-base flex-shrink-0">
              {freelancer?.full_name?.[0] || "F"}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm truncate">
                  {freelancer?.full_name || "Unknown Freelancer"}
                </span>
                {freelancer?.identity_verification_status === "verified" && (
                  <span className="flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <BadgeCheck className="h-2.5 w-2.5" /> KYC VERIFIED
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {freelancer?.professional_headline || "Freelance Specialist"}
              </div>
              <div className="text-xs text-slate-500 font-mono truncate">
                {freelancer?.user?.email || "No email on record"}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-xs font-mono">
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">Freelancer UUID</span>
              <span className="text-slate-300 text-[11px]">{freelancer?.id?.slice(0, 10)}...</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block">Rate / Location</span>
              <span className="text-slate-300 text-[11px]">
                {freelancer?.hourly_rate ? `$${freelancer.hourly_rate}/hr` : "Fixed rate"} · {freelancer?.country || "Global"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Contract Specification / Description */}
      {contract.description && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-mono flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-400" />
            <span>Scope of Work & Specification</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {contract.description}
          </p>
        </div>
      )}

      {/* 6. Milestones & Escrow Release Ledger */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 bg-[#070B14] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-mono">
              Milestone Escrow Ledger ({milestones.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Escrow custody governed by WEYVORA Escrow Protection
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {milestones.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              No milestone records attached to this contract agreement.
            </div>
          ) : (
            milestones.map((m: any, idx: number) => {
              const isApproved = m.status === "approved" || m.status === "released";
              const isSubmitted = m.status === "submitted";
              const isFunded = m.status === "funded";

              return (
                <div key={m.id} className="p-4 hover:bg-slate-800/30 transition-colors space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-6 w-6 rounded-md bg-[#070B14] border border-slate-800 font-mono text-xs flex items-center justify-center text-slate-400 font-bold">
                        {idx + 1}
                      </span>
                      <div>
                        <h3 className="font-semibold text-white text-xs">{m.title}</h3>
                        <div className="text-[10px] font-mono text-slate-500">{m.id}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-emerald-400 text-sm">
                        ${Number(m.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {m.currency}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                          isApproved
                            ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                            : isSubmitted
                            ? "bg-amber-950/60 text-amber-300 border border-amber-800"
                            : isFunded
                            ? "bg-blue-950/60 text-blue-300 border border-blue-800"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                  </div>

                  {m.description && (
                    <p className="text-xs text-slate-400 pl-8.5 font-sans">
                      {m.description}
                    </p>
                  )}

                  {/* Submission Deliverables & Metadata */}
                  {(m.deliverables || m.submission_notes) && (
                    <div className="ml-8.5 p-3 rounded-lg bg-[#070B14] border border-slate-800 text-xs space-y-1">
                      {m.deliverables && (
                        <div className="flex items-center gap-1.5 text-blue-400 font-mono text-[11px]">
                          <ExternalLink className="h-3 w-3" />
                          <span className="text-slate-500">Deliverable:</span>
                          <a
                            href={m.deliverables}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline hover:text-blue-300 truncate max-w-md"
                          >
                            {m.deliverables}
                          </a>
                        </div>
                      )}
                      {m.submission_notes && (
                        <div className="text-slate-300 text-[11px]">
                          <span className="text-slate-500 font-mono">Submission Note: </span>
                          {m.submission_notes}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Dates Footnote */}
                  <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-slate-500 pl-8.5 pt-1">
                    {m.due_date && <span>Due: {new Date(m.due_date).toLocaleDateString()}</span>}
                    {m.submitted_at && (
                      <span className="text-amber-400/80">
                        Submitted: {new Date(m.submitted_at).toLocaleDateString()}
                      </span>
                    )}
                    {m.approved_at && (
                      <span className="text-emerald-400/80">
                        Approved: {new Date(m.approved_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 7. Transactions & Escrow Settlement Ledger */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 bg-[#070B14] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-emerald-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-mono">
              Related Transactions & Escrow Records ({transactions.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Immutable settlement audit trail
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">TX Reference</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 font-mono">
                    No transactions settled under this contract agreement.
                  </td>
                </tr>
              ) : (
                transactions.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-blue-400">
                      {tx.reference_id || tx.id.slice(0, 8)}
                    </td>

                    <td className="py-3 px-4 font-mono text-[10px] uppercase">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {tx.type}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-mono font-medium text-white">
                      ${Number(tx.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {tx.currency}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                          tx.status === "completed"
                            ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                            : tx.status === "failed"
                            ? "bg-rose-950/60 text-rose-300 border border-rose-800"
                            : "bg-amber-950/60 text-amber-300 border border-amber-800"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 truncate max-w-sm">
                      {tx.description || "Milestone payment settlement"}
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      {new Date(tx.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 8. Contract Audit Trail (if entries exist) */}
      {auditLogs && auditLogs.length > 0 && (
        <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 bg-[#070B14] border-b border-slate-800 flex items-center gap-2">
            <History className="h-4 w-4 text-blue-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-mono">
              Administrative Audit Interventions ({auditLogs.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-800/80">
            {auditLogs.map((log: any) => (
              <div key={log.id} className="p-3.5 text-xs flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-white font-semibold">{log.action}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{log.notes}</div>
                </div>
                <div className="text-right font-mono text-[10px] text-slate-500 whitespace-nowrap">
                  <div>{log.admin?.email || log.admin_id}</div>
                  <div>{new Date(log.created_at).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

