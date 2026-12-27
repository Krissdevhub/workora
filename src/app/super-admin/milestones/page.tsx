import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdminPermission } from "@/lib/admin/auth";
import { Layers, Calendar, DollarSign, ShieldAlert, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminMilestonesPage() {
  await requireAdminPermission("contracts:read");
  const adminClient = (await createAdminClient()) as any;

  const { data: milestones } = await adminClient
    .from("milestones")
    .select(`
      id,
      contract_id,
      title,
      amount,
      currency,
      status,
      due_date,
      submitted_at,
      approved_at,
      created_at,
      contract:contracts!milestones_contract_id_fkey(id, title)
    `)
    .order("created_at", { ascending: false })
    .limit(50);

  const totalEscrow = (milestones || [])
    .filter((m: any) => m.status === "funded" || m.status === "submitted")
    .reduce((acc: number, m: any) => acc + Number(m.amount || 0), 0);

  const totalApproved = (milestones || [])
    .filter((m: any) => m.status === "approved" || m.status === "released")
    .reduce((acc: number, m: any) => acc + Number(m.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
              Escrow Custody & Deliveries
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Layers className="h-6 w-6 text-blue-400" />
            Milestones Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Oversight of contract milestone statuses, escrow custody releases, and delivery submissions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-3 py-1.5 bg-[#0F172A] text-blue-400 border border-slate-800 rounded-lg">
            {(milestones || []).length} Milestones Tracked
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>In Custody (Escrow)</span>
            <DollarSign className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-blue-400 mt-1.5">
            ${totalEscrow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Funded & submitted milestones</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Released / Settled</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1.5">
            ${totalApproved.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Approved and paid to freelancers</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0A0E1A] border border-slate-800 col-span-2 md:col-span-1">
          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span>Pending Review</span>
            <Layers className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1.5">
            {(milestones || []).filter((m: any) => m.status === "submitted").length}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Work submitted awaiting sign-off</div>
        </div>
      </div>

      {/* Milestones Table */}
      <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Milestone</th>
                <th className="py-3 px-4">Contract Reference</th>
                <th className="py-3 px-4">Escrow Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Deadline</th>
                <th className="py-3 px-4">Created Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {(milestones || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No milestone records found.
                  </td>
                </tr>
              ) : (
                (milestones || []).map((m: any) => (
                  <tr key={m.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{m.title}</div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">{m.id}</div>
                    </td>

                    <td className="py-3 px-4">
                      {m.contract_id ? (
                        <Link
                          href={`/super-admin/contracts/${m.contract_id}`}
                          className="group inline-block"
                        >
                          <div className="text-blue-400 group-hover:text-blue-300 group-hover:underline truncate max-w-xs font-medium">
                            {m.contract?.title || "Contract Agreement"}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                            {m.contract_id.slice(0, 8)}...
                          </div>
                        </Link>
                      ) : (
                        <span className="text-slate-400">No Contract</span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono font-medium text-emerald-400">
                      ${Number(m.amount || 0).toFixed(2)} {m.currency}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                          m.status === "approved" || m.status === "released"
                            ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800"
                            : m.status === "submitted"
                            ? "bg-amber-950/60 text-amber-300 border border-amber-800"
                            : m.status === "funded"
                            ? "bg-blue-950/60 text-blue-300 border border-blue-800"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {m.due_date ? new Date(m.due_date).toLocaleDateString() : "Open deadline"}
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(m.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
