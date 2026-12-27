import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Building,
  Mail,
  Calendar,
  Globe,
  Clock,
  ShieldCheck,
  FolderGit2,
  FileCheck2,
  History,
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  DollarSign,
  AlertTriangle,
  Layers,
  ChevronRight,
  FileText,
  ExternalLink,
  Phone,
  MapPin,
  Wallet,
  Star,
  UserCheck,
} from "lucide-react";
import { getAdminClientDetails } from "@/app/actions/super-admin";
import { VerificationDecisionPanel } from "@/components/super-admin/VerificationDecisionPanel";

export const dynamic = "force-dynamic";

export default async function AdminClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data;
  try {
    data = await getAdminClientDetails(id);
  } catch {
    notFound();
  }

  const {
    client,
    onboardingMetadata,
    verificationDocument,
    wallet,
    paymentOrders,
    reviews,
    projects,
    contracts,
    milestones,
    transactions,
    financialSummary,
    categorizedContracts,
    auditLogs,
  } = data;

  const accountStatus = client.user?.profile_status || "incomplete";

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Back button */}
      <div>
        <Link
          href="/super-admin/clients"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Client Directory</span>
        </Link>
      </div>

      {/* Header Profile Identity Card */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center font-mono font-bold text-lg text-blue-400">
              {client.full_name?.[0] || client.company_name?.[0] || "C"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-white tracking-tight">
                  {client.full_name || "Unnamed Client"}
                </h1>
                {client.business_verification_status === "verified" && (
                  <span className="flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <BadgeCheck className="h-3 w-3" /> VERIFIED
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-mono uppercase ${
                    client.user?.profile_status === "suspended" ||
                    client.user?.profile_status === "banned"
                      ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                      : client.user?.profile_status === "pending_verification"
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      : client.user?.profile_status === "incomplete"
                      ? "bg-slate-800 text-slate-300 border border-slate-700"
                      : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  }`}
                >
                  {client.user?.profile_status || "incomplete"}
                </span>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Building className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-medium text-slate-300">
                  {client.company_name || "Independent Client"}
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-slate-400">{client.user?.email}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono pt-3 md:pt-0 border-t md:border-t-0 border-[#1E293B]">
            <div>
              <div className="text-slate-400 text-[10px] uppercase">Client Profile UUID</div>
              <div className="text-slate-300 text-[11px] truncate max-w-[140px]">{client.id}</div>
            </div>
            <div>
              <div className="text-slate-400 text-[10px] uppercase">User UUID</div>
              <div className="text-slate-300 text-[11px] truncate max-w-[140px]">{client.user_id}</div>
            </div>
          </div>
        </div>

        {/* 4-Column Financial & Operational Reconciliation Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-[#1E293B]">
          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Settled Spend</div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
              ${financialSummary.totalSpent.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">Completed milestone payouts</div>
          </div>

          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Escrow in Custody</div>
            <div className="text-xl font-bold font-mono text-indigo-300 mt-1">
              ${financialSummary.activeEscrow.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">Committed in active milestones</div>
          </div>

          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Contracts Total</div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-1">
              {financialSummary.totalContractsCount}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              {financialSummary.activeContractsCount} active · {financialSummary.completedContractsCount} completed
            </div>
          </div>

          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Projects Posted</div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-1">
              {projects.length}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">Genuine database records</div>
          </div>
        </div>
      </div>

      {/* Super Admin Verification & Activation Control Bar */}
      <VerificationDecisionPanel
        entityType="client"
        profileId={client.id}
        userId={client.user_id}
        displayName={`${client.company_name || client.full_name || "Client"} (${client.user?.email || ""})`}
        verificationStatus={client.business_verification_status || "unverified"}
        accountStatus={accountStatus}
        hasUploadedDocument={Boolean(verificationDocument)}
      />

      {/* STAGE 1: Onboarding Submission & Business Verification Dossier */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1E293B]">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-blue-400">
              Stage 1 · Verification Review
            </span>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mt-0.5">
              <UserCheck className="h-4 w-4 text-blue-400" />
              Submitted Onboarding Details &amp; Company Document
            </h2>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="px-2 py-0.5 rounded bg-[#070B14] border border-[#1E293B] text-slate-300">
              Completion: {client.profile_completion || 0}%
            </span>
            <span className="px-2 py-0.5 rounded bg-[#070B14] border border-[#1E293B] text-slate-300">
              Onboarding: {client.user?.onboarding_completed ? "Submitted" : `Step ${client.user?.onboarding_step || 1}`}
            </span>
          </div>
        </div>

        {/* Uploaded Company Document Card */}
        <div
          className={`p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            verificationDocument
              ? "bg-emerald-950/20 border-emerald-500/30"
              : "bg-amber-950/20 border-amber-500/30"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg border ${
                verificationDocument
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-amber-500/10 border-amber-500/30 text-amber-400"
              }`}
            >
              <FileText className="h-5 w-5" />
            </div>
            <div className="text-xs space-y-0.5">
              <div className="font-semibold text-white">
                {verificationDocument
                  ? verificationDocument.fileName
                  : "No Company Verification Document Uploaded"}
              </div>
              {verificationDocument ? (
                <div className="text-[11px] font-mono text-slate-400">
                  Size: {verificationDocument.fileSize || "Unknown"} · Bucket: {verificationDocument.bucket}
                  {verificationDocument.uploadedAt
                    ? ` · Uploaded ${new Date(verificationDocument.uploadedAt).toLocaleString()}`
                    : ""}
                </div>
              ) : (
                <div className="text-[11px] text-amber-300/90">
                  Client completed Step 8 without attaching a registration/GST certificate (optional step). Verify business website &amp; identity fields below before approving.
                </div>
              )}
            </div>
          </div>

          {verificationDocument?.signedUrl && (
            <a
              href={verificationDocument.signedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>View / Download Document</span>
            </a>
          )}
        </div>

        {/* All Submitted Onboarding Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] space-y-2">
            <div className="text-[10px] font-mono uppercase text-slate-400">Authorized Representative</div>
            <div className="space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Full Name:</span>
                <span className="text-white font-medium text-right">{client.full_name || "Not provided"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Email:</span>
                <span className="text-slate-200 font-mono text-right truncate">{client.user?.email || "—"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1"><Phone className="h-3 w-3" /> Phone:</span>
                <span className="text-slate-200 font-mono text-right">{onboardingMetadata?.phone || "Not provided"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Language:</span>
                <span className="text-slate-200 text-right">{onboardingMetadata?.language || "English"}</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] space-y-2">
            <div className="text-[10px] font-mono uppercase text-slate-400">Organization &amp; Business Identity</div>
            <div className="space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Company:</span>
                <span className="text-white font-medium text-right">{client.company_name || "Not provided"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Industry:</span>
                <span className="text-slate-200 text-right">{client.industry || "Not specified"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Company Size:</span>
                <span className="text-slate-200 text-right">{client.company_size || "Not specified"}</span>
              </div>
              <div className="flex justify-between gap-2 items-center">
                <span className="text-slate-400">Website:</span>
                {client.company_website ? (
                  <a
                    href={client.company_website.startsWith("http") ? client.company_website : `https://${client.company_website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline font-mono truncate max-w-[180px]"
                  >
                    {client.company_website}
                  </a>
                ) : (
                  <span className="text-slate-500">Not provided</span>
                )}
              </div>
              {onboardingMetadata?.linkedin && (
                <div className="flex justify-between gap-2 items-center">
                  <span className="text-slate-400">LinkedIn:</span>
                  <a
                    href={onboardingMetadata.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline font-mono truncate max-w-[180px]"
                  >
                    Profile Link
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] space-y-2">
            <div className="text-[10px] font-mono uppercase text-slate-400">Location &amp; Timestamps</div>
            <div className="space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1"><MapPin className="h-3 w-3" /> Country:</span>
                <span className="text-white text-right">{client.country || "Not provided"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">City / State:</span>
                <span className="text-slate-200 text-right">
                  {[onboardingMetadata?.city, onboardingMetadata?.state].filter(Boolean).join(", ") || "Not specified"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1"><Clock className="h-3 w-3" /> Timezone:</span>
                <span className="text-slate-200 font-mono text-right">{client.timezone || "Not set"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1"><Calendar className="h-3 w-3" /> Registered:</span>
                <span className="text-slate-300 font-mono text-right">
                  {new Date(client.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {(client.company_description || onboardingMetadata?.hiring_summary) && (
          <div className="p-3.5 rounded-md bg-[#070B14] border border-[#1E293B] space-y-1 text-xs">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              Company Overview &amp; Hiring Requirements Submitted During Onboarding
            </div>
            <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
              {client.company_description || onboardingMetadata?.hiring_summary}
            </p>
          </div>
        )}
      </div>

      {/* STAGE 2 HEADER: Complete Post-Verification Activity & Financial Chittha */}
      <div className="pt-2 border-t border-[#1E293B] flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
            Stage 2 · Account Lifecycle Ledger
          </span>
          <h2 className="text-sm font-bold text-white mt-0.5">
            Complete Marketplace Activity, Wallet &amp; Project History
          </h2>
        </div>
        {wallet && (
          <div className="text-xs font-mono px-3 py-1 rounded bg-[#0F172A] border border-[#1E293B] text-slate-300 flex items-center gap-2">
            <Wallet className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              Wallet ({wallet.currency || "INR"}):{" "}
              <strong className="text-emerald-400">
                {wallet.currency === "USD" ? "$" : "₹"}
                {((Number(wallet.available_balance_minor || 0)) / 100).toFixed(2)}
              </strong>
              {" "}available ·{" "}
              {wallet.currency === "USD" ? "$" : "₹"}
              {((Number(wallet.reserved_balance_minor || 0)) / 100).toFixed(2)} reserved
            </span>
          </div>
        )}
      </div>

      {/* Two Column Layout: Contracts & Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Contracts Section */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-blue-400" />
              Contracts Ledger ({contracts.length})
            </h2>
            <span className="text-[10px] font-mono text-slate-400">
              {financialSummary.activeContractsCount} Active
            </span>
          </div>

          <div className="space-y-2.5">
            {contracts.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No contract records associated with this client.
              </div>
            ) : (
              contracts.map((c: any) => (
                <Link
                  key={c.id}
                  href={`/super-admin/contracts/${c.id}`}
                  className="block p-3 bg-[#070B14] border border-[#1E293B] hover:border-blue-500/40 rounded-md space-y-1.5 text-xs transition-colors group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white truncate max-w-xs group-hover:text-blue-400 transition-colors">
                      {c.title}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-mono uppercase ${
                        c.status === "active"
                          ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          : c.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : "bg-slate-800 text-slate-400 border border-slate-700"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>Freelancer: {c.freelancer?.full_name || "Assigned Freelancer"}</span>
                    <span className="font-bold text-slate-200">
                      ${Number(c.total_amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} {c.currency}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between">
                    <span>{c.id}</span>
                    <span className="text-blue-400">Inspect Contract →</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Projects Posted Section */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <FolderGit2 className="h-4 w-4 text-blue-400" />
              Posted Projects ({projects.length})
            </h2>
            <span className="text-[10px] font-mono text-slate-400">Actual Database Rows</span>
          </div>

          <div className="space-y-2.5">
            {projects.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No projects posted by this client profile.
              </div>
            ) : (
              projects.map((p: any) => (
                <div
                  key={p.id}
                  className="p-3 bg-[#070B14] border border-[#1E293B] rounded-md space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white truncate max-w-xs">{p.title}</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-300 border border-slate-700">
                      {p.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>
                      Budget: ${p.budget_min || 0} - ${p.budget_max || 0} {p.currency}
                    </span>
                    <span>Proposals: {p.proposal_count || 0}</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">{p.id}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Two Column Layout: Milestone Escrow & Settled Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Milestones Escrow Breakdown */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-indigo-400" />
              Milestone Escrow Commitments ({milestones.length})
            </h2>
          </div>

          <div className="space-y-2">
            {milestones.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No milestone escrow records found for this client.
              </div>
            ) : (
              milestones.map((m: any) => (
                <div
                  key={m.id}
                  className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md flex items-center justify-between text-xs font-mono"
                >
                  <div>
                    <div className="font-medium text-slate-200 truncate max-w-xs">{m.title}</div>
                    <div className="text-[10px] text-slate-400">
                      Due: {m.due_date ? new Date(m.due_date).toLocaleDateString() : "Immediate"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-200">
                      ${Number(m.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} {m.currency}
                    </div>
                    <span
                      className={`inline-block px-1 py-0.2 rounded text-[9px] uppercase font-semibold ${
                        m.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : m.status === "submitted" || m.status === "funded"
                          ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                          : "bg-slate-800 text-slate-400 border border-slate-700"
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Transactions History */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-emerald-400" />
              Completed Transactions Ledger ({transactions.length})
            </h2>
          </div>

          <div className="space-y-2">
            {transactions.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No transaction records on file.
              </div>
            ) : (
              transactions.map((tx: any) => (
                <div
                  key={tx.id}
                  className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md flex items-center justify-between text-xs font-mono"
                >
                  <div>
                    <div className="font-semibold text-blue-400">{tx.reference_id}</div>
                    <div className="text-[10px] text-slate-400 truncate max-w-xs mt-0.5">
                      {tx.description}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-emerald-400">
                      ${Number(tx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} {tx.currency}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Wallet Deposits (payment_orders) & Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-emerald-400" />
              Wallet Deposit Orders ({paymentOrders.length})
            </h2>
          </div>
          <div className="space-y-2">
            {paymentOrders.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No wallet top-up requests submitted yet.
              </div>
            ) : (
              paymentOrders.map((po: any) => (
                <div
                  key={po.id}
                  className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md flex items-center justify-between text-xs font-mono"
                >
                  <div>
                    <div className="text-blue-400 font-semibold">{po.order_reference}</div>
                    <div className="text-[10px] text-slate-400">
                      UTR: {po.utr_reference || "Not submitted"} · {new Date(po.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-white">
                      {po.currency === "USD" ? "$" : "₹"}
                      {(Number(po.amount_minor || 0) / 100).toFixed(2)}
                    </div>
                    <span className="text-[10px] uppercase text-slate-400">{po.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <Star className="h-4 w-4 text-amber-400" />
              Reviews &amp; Feedback History ({reviews.length})
            </h2>
          </div>
          <div className="space-y-2">
            {reviews.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No marketplace reviews submitted or received yet.
              </div>
            ) : (
              reviews.map((rev: any) => (
                <div
                  key={rev.id}
                  className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white truncate max-w-xs">
                      {rev.title || rev.contract?.title || "Contract Review"}
                    </span>
                    <span className="font-mono text-amber-400 font-bold">{rev.rating}/5 ★</span>
                  </div>
                  {rev.comment && (
                    <p className="text-[11px] text-slate-400 italic truncate">&quot;{rev.comment}&quot;</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Administrative Audit Logs for this Client */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
        <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5 mb-3 pb-2 border-b border-[#1E293B]">
          <History className="h-4 w-4 text-slate-400" />
          Administrative Audit History for this Client ({auditLogs.length})
        </h2>

        {auditLogs.length === 0 ? (
          <div className="py-6 text-center text-xs font-mono text-slate-400">
            No privileged administrative interventions logged for this account.
          </div>
        ) : (
          <div className="space-y-2">
            {auditLogs.map((log: any) => (
              <div
                key={log.id}
                className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md text-xs font-mono flex items-center justify-between"
              >
                <div>
                  <span className="font-bold text-white">{log.action}</span>
                  {log.notes && (
                    <span className="text-slate-400 ml-2 italic">&quot;{log.notes}&quot;</span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400">
                  {new Date(log.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
