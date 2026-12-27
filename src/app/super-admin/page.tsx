import Link from "next/link";
import {
  Users,
  Briefcase,
  DollarSign,
  ShieldAlert,
  ArrowUpRight,
  FolderGit2,
  FileCheck2,
  Clock,
  CheckCircle,
  AlertTriangle,
  History,
  Scale,
  BadgeCheck,
  Radio,
  Sliders,
  CreditCard,
  Star,
  Activity,
  Layers,
  ChevronRight,
} from "lucide-react";
import { getSuperAdminDashboardMetrics } from "@/app/actions/super-admin";

export const dynamic = "force-dynamic";

export default async function SuperAdminDashboardPage() {
  const data = await getSuperAdminDashboardMetrics();

  const pendingInterventionsCount =
    data.trustAndSafety.openDisputes +
    data.trustAndSafety.pendingIdentityVerifications +
    data.trustAndSafety.pendingBusinessVerifications +
    data.finance.pendingWithdrawalsCount;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Cockpit Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1E293B]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-mono font-semibold tracking-wider text-slate-400 uppercase">
              Operations Center · Live Database
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
            Executive Command Cockpit
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/super-admin/finance"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-slate-200 border border-[#1E293B] hover:border-slate-600 transition-colors flex items-center gap-1.5"
          >
            <CreditCard className="h-3.5 w-3.5 text-blue-400" />
            <span>Financial Hub</span>
          </Link>
          <Link
            href="/super-admin/accounts"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors flex items-center gap-1.5"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
            <span>Account Controls</span>
          </Link>
        </div>
      </div>

      {/* Payment Gateway Status Bar */}
      <div className="p-3.5 rounded-lg bg-[#0F172A] border border-[#1E293B] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`p-1.5 rounded-md border ${
              data.finance.isSandbox
                ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="text-xs">
            <span className="font-semibold text-slate-200">
              {data.finance.isSandbox
                ? "Payment Gateway in Manual / Verification Mode:"
                : "Live Payment Processing Active:"}
            </span>{" "}
            <span className="text-slate-400">
              {data.finance.isSandbox
                ? "External automated bank gateways are disabled. Manual UPI requests & internal ledger operations require Super Admin verification."
                : "Automated provider collection is enabled alongside double-entry wallet ledger auditing."}
            </span>
          </div>
        </div>
        <Link
          href="/super-admin/settings"
          className="text-xs font-mono font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap flex items-center gap-1"
        >
          <span>Configuration</span>
          <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Financial Matrix (Compact Linear-Style 4-Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Gross Volume */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Completed Volume</span>
            <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tracking-tight text-white">
              ${data.finance.grossVolume.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-400">
              Gross settled transactions
            </div>
          </div>
        </div>

        {/* Platform Commission */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Platform Commission</span>
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 bg-blue-500/10 text-blue-400 rounded border border-blue-500/20">
              {Number(data.finance.commissionRatePercent || 5).toFixed(1)}%
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tracking-tight text-blue-400">
              ${data.finance.totalCommission.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-400">
              Net platform fees captured
            </div>
          </div>
        </div>

        {/* Escrow Custody */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Milestone Escrow in Custody</span>
            <FileCheck2 className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tracking-tight text-indigo-300">
              ${data.finance.activeEscrow.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-400">
              {data.contracts.active} active contracts funded
            </div>
          </div>
        </div>

        {/* Pending Payouts */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Pending Payout Requests</span>
            <Clock className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tracking-tight text-amber-400">
              ${data.finance.pendingWithdrawalAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-400">
              {data.finance.pendingWithdrawalsCount} requests in audit queue
            </div>
          </div>
        </div>
      </div>

      {/* Operational Domain Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Community */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-blue-400" />
              Community
            </span>
            <Link
              href="/super-admin/clients"
              className="text-[11px] font-mono text-blue-400 hover:text-blue-300"
            >
              Directory →
            </Link>
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Total Accounts:</span>
              <span className="font-mono font-bold text-slate-200">{data.users.total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Clients:</span>
              <span className="font-mono text-slate-300">{data.users.clients}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Freelancers:</span>
              <span className="font-mono text-slate-300">{data.users.freelancers}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Pending Review / Suspended:</span>
              <span className="font-mono text-amber-400 font-semibold">
                {data.users.pendingReview} / <span className="text-rose-400">{data.users.suspended}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Marketplace */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <FolderGit2 className="h-3.5 w-3.5 text-blue-400" />
              Projects
            </span>
            <Link
              href="/super-admin/projects"
              className="text-[11px] font-mono text-blue-400 hover:text-blue-300"
            >
              Listings →
            </Link>
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Total Projects:</span>
              <span className="font-mono font-bold text-slate-200">{data.projects.total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Open / Receiving:</span>
              <span className="font-mono text-emerald-400">{data.projects.published}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">In Progress / Awarded:</span>
              <span className="font-mono text-blue-400">{data.projects.inProgress}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Completed:</span>
              <span className="font-mono text-slate-300">{data.projects.completed}</span>
            </div>
          </div>
        </div>

        {/* Contracts */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <FileCheck2 className="h-3.5 w-3.5 text-blue-400" />
              Contracts
            </span>
            <Link
              href="/super-admin/contracts"
              className="text-[11px] font-mono text-blue-400 hover:text-blue-300"
            >
              Ledger →
            </Link>
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Total Contracts:</span>
              <span className="font-mono font-bold text-slate-200">{data.contracts.total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Active Escrow:</span>
              <span className="font-mono text-indigo-300">{data.contracts.active}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Completed & Settled:</span>
              <span className="font-mono text-emerald-400">{data.contracts.completed}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Disputed:</span>
              <span className="font-mono text-amber-400">{data.contracts.disputed}</span>
            </div>
          </div>
        </div>

        {/* Trust & Safety Queue */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />
              Action Queue
            </span>
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {pendingInterventionsCount} PENDING
            </span>
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Open Disputes:</span>
              <Link
                href="/super-admin/disputes"
                className="font-mono text-amber-400 hover:underline font-semibold"
              >
                {data.trustAndSafety.openDisputes}
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Freelancer KYC:</span>
              <Link
                href="/super-admin/verifications"
                className="font-mono text-slate-300 hover:underline"
              >
                {data.trustAndSafety.pendingIdentityVerifications}
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Client Business:</span>
              <Link
                href="/super-admin/verifications"
                className="font-mono text-slate-300 hover:underline"
              >
                {data.trustAndSafety.pendingBusinessVerifications}
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Payout Requests:</span>
              <Link
                href="/super-admin/finance"
                className="font-mono text-slate-300 hover:underline"
              >
                {data.finance.pendingWithdrawalsCount}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Quick Actions & Live Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2 Cols: Operational Modules & Direct Access */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B]">
            <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono mb-3 flex items-center gap-2">
              <Sliders className="h-3.5 w-3.5 text-blue-400" />
              Administrative Governance Modules
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <Link
                href="/super-admin/accounts"
                className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] hover:border-slate-600 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white">
                    Account Controls
                  </span>
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Quarantine, suspend, or freeze payouts
                </p>
              </Link>

              <Link
                href="/super-admin/reviews"
                className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] hover:border-slate-600 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white">
                    Reviews & Reputation
                  </span>
                  <Star className="h-3.5 w-3.5 text-amber-400" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Reputation integrity & visibility toggling
                </p>
              </Link>

              <Link
                href="/super-admin/disputes"
                className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] hover:border-slate-600 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white">
                    Disputes Arbitration
                  </span>
                  <Scale className="h-3.5 w-3.5 text-blue-400" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Milestone mediation & binding verdicts
                </p>
              </Link>

              <Link
                href="/super-admin/verifications"
                className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] hover:border-slate-600 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white">
                    Verifications
                  </span>
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Identity KYC and corporate credentials
                </p>
              </Link>

              <Link
                href="/super-admin/notifications"
                className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] hover:border-slate-600 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white">
                    Broadcast Center
                  </span>
                  <Radio className="h-3.5 w-3.5 text-indigo-400" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Platform advisories & direct messaging
                </p>
              </Link>

              <Link
                href="/super-admin/settings"
                className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] hover:border-slate-600 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white">
                    Platform Settings
                  </span>
                  <Sliders className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Commission %, budget limits, safe rails
                </p>
              </Link>
            </div>
          </div>
        </div>

        {/* Right Col: Live Append-Only Audit Stream */}
        <div className="p-4 rounded-lg bg-[#0F172A] border border-[#1E293B] flex flex-col">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-800 mb-3">
            <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-blue-400" />
              Live Audit Stream
            </h2>
            <Link
              href="/super-admin/audit-logs"
              className="text-[11px] font-mono text-blue-400 hover:text-blue-300"
            >
              Full Ledger →
            </Link>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto max-h-[380px] pr-1">
            {data.recentActivity.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No recent administrative actions logged.
              </div>
            ) : (
              data.recentActivity.map((log: any) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-md bg-[#070B14] border border-[#1E293B] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-200 text-[11px] truncate max-w-[170px]">
                      {log.action}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(log.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <span>By:</span>
                    <span className="font-mono text-blue-400 truncate">
                      {log.admin?.email || "Admin"}
                    </span>
                  </div>
                  {log.notes && (
                    <div className="text-[11px] text-slate-400 truncate italic">
                      &quot;{log.notes}&quot;
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
