import Link from "next/link";
import {
  Users,
  FolderGit2,
  DollarSign,
  AlertTriangle,
  ShieldCheck,
  ChevronRight,
  Lock,
  Zap,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { getAdminOverviewStats } from "@/app/actions/admin";

export const metadata = {
  title: "Admin Console | Workora",
};

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const stats = await getAdminOverviewStats();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Platform Administration Console
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Superuser overview of marketplace security, early access sample listings, contact masking logs, and bid allocations.
          </p>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 border border-green-200 text-xs font-semibold text-green-700">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
          System Normal • Early Access V3.2
        </div>
      </div>

      {/* Quick Launchpad to Controlled Systems */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/admin/projects"
          className="p-5 rounded-2xl border border-blue-200 bg-white hover:border-[#1B3A6B] hover:shadow-xs transition-all flex flex-col justify-between group"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-blue-50 text-[#1B3A6B]">
                <FolderGit2 className="h-5 w-5" />
              </span>
              <span className="badge badge-blue text-[10px]">
                {stats.sampleProjectsCount} Samples
              </span>
            </div>
            <h3 className="font-bold text-sm text-gray-900 group-hover:text-[#1B3A6B]">
              Sample Projects &amp; Discovery
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Seed, toggle visibility, and moderate the 12 Early Access technical sample listings.
            </p>
          </div>
          <div className="mt-4 flex items-center text-xs font-bold text-blue-700 group-hover:translate-x-1 transition-transform">
            Manage catalogue <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </div>
        </Link>

        <Link
          href="/admin/contact-logs"
          className="p-5 rounded-2xl border border-red-200 bg-white hover:border-red-500 hover:shadow-xs transition-all flex flex-col justify-between group"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-red-50 text-red-600">
                <Lock className="h-5 w-5" />
              </span>
              <span className="badge badge-red text-[10px]">
                {stats.contactMaskingViolations} Events
              </span>
            </div>
            <h3 className="font-bold text-sm text-gray-900 group-hover:text-red-700">
              Contact Masking &amp; Safety
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Review algorithmic redactions of emails, phone numbers, WhatsApp, and meeting links.
            </p>
          </div>
          <div className="mt-4 flex items-center text-xs font-bold text-red-700 group-hover:translate-x-1 transition-transform">
            Inspect security log <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </div>
        </Link>

        <Link
          href="/admin/bids"
          className="p-5 rounded-2xl border border-purple-200 bg-white hover:border-purple-500 hover:shadow-xs transition-all flex flex-col justify-between group"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-purple-50 text-purple-700">
                <Zap className="h-5 w-5" />
              </span>
              <span className="badge badge-purple text-[10px]">
                {stats.bidLedgerEvents} Events
              </span>
            </div>
            <h3 className="font-bold text-sm text-gray-900 group-hover:text-purple-700">
              Bid Ledger &amp; Membership
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Track 20-bid promotional grants, proposals consumed, and tier upgrades.
            </p>
          </div>
          <div className="mt-4 flex items-center text-xs font-bold text-purple-700 group-hover:translate-x-1 transition-transform">
            View bid ledger <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </div>
        </Link>
      </div>

      {/* Primary Platform KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Registered Users
          </span>
          <span className="text-2xl font-bold text-gray-900">
            {stats.totalUsers}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            {stats.clientsCount} Clients • {stats.freelancersCount} Talent
          </span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Marketplace Projects
          </span>
          <span className="text-2xl font-bold text-blue-700">
            {stats.totalProjects}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            {stats.genuineProjectsCount} Live • {stats.sampleProjectsCount} Samples
          </span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Circumvention Redactions
          </span>
          <span className="text-2xl font-bold text-red-600">
            {stats.contactMaskingViolations}
          </span>
          <span className="text-[11px] text-red-500 block mt-1">
            Server-side masked contacts
          </span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-gray-500 block mb-1">
            Bid Ledger Events
          </span>
          <span className="text-2xl font-bold text-green-700">
            {stats.bidLedgerEvents}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            Grants, deductions &amp; refunds
          </span>
        </div>
      </div>

      {/* Operational Transparency Box */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-green-600" />
          Production Early Access Architecture &amp; Data Isolation
        </h2>
        <p className="text-xs text-gray-600 leading-relaxed">
          Workora enforces strict client data isolation. Unauthenticated visitors accessing <code>/browse-projects</code> cannot inspect client contact details, corporate identity, or private metadata without authenticating through the Controlled Access Login/Register modal. All demonstration sample projects are isolated with <code>visibility = &apos;early_access_sample&apos;</code> and are barred from receiving live financial bids or creating dummy ledger entries.
        </p>
      </div>
    </div>
  );
}
