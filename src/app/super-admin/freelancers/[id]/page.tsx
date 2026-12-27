import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Briefcase,
  Mail,
  Calendar,
  DollarSign,
  BadgeCheck,
  ShieldAlert,
  Award,
  CheckCircle,
  Clock,
  History,
  ArrowLeft,
  FileCheck2,
  Layers,
  ChevronRight,
  Receipt,
  CreditCard,
  Lock,
  ArrowUpRight,
  FileText,
  ExternalLink,
  UserCheck,
  GraduationCap,
  FolderGit2,
  Send,
  Wallet,
  Star,
} from "lucide-react";
import { getAdminFreelancerDetails } from "@/app/actions/super-admin";
import { VerificationDecisionPanel } from "@/components/super-admin/VerificationDecisionPanel";

export const dynamic = "force-dynamic";

export default async function AdminFreelancerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data;
  try {
    data = await getAdminFreelancerDetails(id);
  } catch {
    notFound();
  }

  const {
    freelancer,
    verificationDocument,
    experiences,
    education,
    portfolio,
    proposals,
    wallet,
    reviews,
    skills,
    certificates,
    assessmentAttempts,
    contracts,
    milestones,
    transactions,
    withdrawals,
    financialSummary,
    auditLogs,
  } = data;

  const accountStatus = freelancer.user?.profile_status || "incomplete";

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Back button */}
      <div>
        <Link
          href="/super-admin/freelancers"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Freelancer Directory</span>
        </Link>
      </div>

      {/* Header Profile Identity Card */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center font-mono font-bold text-lg text-blue-400">
              {freelancer.full_name?.[0] || "F"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-white tracking-tight">
                  {freelancer.full_name || "Unnamed Freelancer"}
                </h1>
                {freelancer.identity_verification_status === "verified" && (
                  <span className="flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <BadgeCheck className="h-3 w-3" /> KYC VERIFIED
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-mono uppercase ${
                    freelancer.user?.profile_status === "suspended" ||
                    freelancer.user?.profile_status === "banned"
                      ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                      : freelancer.user?.profile_status === "pending_verification"
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      : freelancer.user?.profile_status === "incomplete"
                      ? "bg-slate-800 text-slate-300 border border-slate-700"
                      : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  }`}
                >
                  {freelancer.user?.profile_status || "incomplete"}
                </span>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span className="text-slate-300">
                  {freelancer.professional_headline || "Freelancer Profile"}
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-slate-400">{freelancer.user?.email}</span>
                {freelancer.country && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-400">{freelancer.country}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono pt-3 md:pt-0 border-t md:border-t-0 border-[#1E293B]">
            <div>
              <div className="text-slate-400 text-[10px] uppercase">Freelancer UUID</div>
              <div className="text-slate-300 text-[11px] truncate max-w-[140px]">{freelancer.id}</div>
            </div>
            <div>
              <div className="text-slate-400 text-[10px] uppercase">User UUID</div>
              <div className="text-slate-300 text-[11px] truncate max-w-[140px]">{freelancer.user_id}</div>
            </div>
          </div>
        </div>

        {/* 4-Column Financial Matrix Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-[#1E293B]">
          <div className="p-3.5 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Total Earned (Net)</span>
              <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">95% PAYOUT</span>
            </div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
              ${Number(financialSummary.totalEarned || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Gross approved: ${Number(financialSummary.grossApproved || 0).toFixed(2)} (-5% fee: ${Number(financialSummary.platformFee || 0).toFixed(2)})
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Available Balance</span>
              <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">WITHDRAWABLE</span>
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-1">
              ${Number(financialSummary.availableBalance || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Withdrawable funds · ${Number(financialSummary.totalWithdrawn || 0).toFixed(2)} withdrawn
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Escrow In Review</span>
              <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">PENDING</span>
            </div>
            <div className="text-xl font-bold font-mono text-amber-400 mt-1">
              ${Number(financialSummary.grossEscrowPending || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Net take-home receivable: ${Number(financialSummary.netEscrowPending || 0).toFixed(2)}
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-[#070B14] border border-[#1E293B]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Contracts Total</span>
              <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">RATE ${freelancer.hourly_rate || 0}/HR</span>
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-1">
              {contracts.length} <span className="text-xs text-slate-400 font-normal">({financialSummary.activeContractsCount} active)</span>
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Committed: ${Number(financialSummary.totalContractValue || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      {/* Super Admin Verification & Activation Control Bar */}
      <VerificationDecisionPanel
        entityType="freelancer"
        profileId={freelancer.id}
        userId={freelancer.user_id}
        displayName={`${freelancer.full_name || "Freelancer"} (${freelancer.user?.email || ""})`}
        verificationStatus={freelancer.identity_verification_status || "unverified"}
        accountStatus={accountStatus}
        hasUploadedDocument={Boolean(verificationDocument)}
      />

      {/* STAGE 1: Submitted Onboarding Dossier & KYC Document */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1E293B]">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-blue-400">
              Stage 1 · Verification Review
            </span>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mt-0.5">
              <UserCheck className="h-4 w-4 text-blue-400" />
              Submitted Onboarding Dossier &amp; Identity KYC Document
            </h2>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="px-2 py-0.5 rounded bg-[#070B14] border border-[#1E293B] text-slate-300">
              Completion: {freelancer.profile_completion || 0}%
            </span>
            <span className="px-2 py-0.5 rounded bg-[#070B14] border border-[#1E293B] text-slate-300">
              Onboarding: {freelancer.user?.onboarding_completed ? "Submitted" : `Step ${freelancer.user?.onboarding_step || 1}`}
            </span>
          </div>
        </div>

        {/* Uploaded KYC ID Document Card */}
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
                  : "No Identity / KYC Document Uploaded"}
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
                  Freelancer completed onboarding without attaching a government ID scan. Review portfolio, experience &amp; profile fields before approving.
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
              <span>View / Download ID Document</span>
            </a>
          )}
        </div>

        {/* Core Onboarding Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-slate-400">Profile &amp; Rate</div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Headline:</span>
              <span className="text-white font-medium text-right">{freelancer.professional_headline || "Not set"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Hourly Rate:</span>
              <span className="text-emerald-400 font-mono text-right">${freelancer.hourly_rate || 0}/hr ({freelancer.preferred_currency || "USD"})</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Country / TZ:</span>
              <span className="text-slate-200 text-right">{freelancer.country || "—"} ({freelancer.timezone || "—"})</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Languages:</span>
              <span className="text-slate-200 text-right">
                {Array.isArray(freelancer.languages) && freelancer.languages.length > 0
                  ? freelancer.languages.join(", ")
                  : "Not specified"}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-slate-400">Work Experience ({experiences.length}) &amp; Education ({education.length})</div>
            {experiences.length === 0 && education.length === 0 ? (
              <div className="text-slate-500">No work experience or education added.</div>
            ) : (
              <div className="space-y-1">
                {experiences.slice(0, 2).map((exp: any) => (
                  <div key={exp.id} className="text-[11px] text-slate-200 truncate">
                    • {exp.job_title} @ {exp.company_name}
                  </div>
                ))}
                {education.slice(0, 2).map((edu: any) => (
                  <div key={edu.id} className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                    <GraduationCap className="h-3 w-3 shrink-0" />
                    {edu.degree} — {edu.institution_name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 rounded-md bg-[#070B14] border border-[#1E293B] space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-slate-400">Portfolio Projects ({portfolio.length})</div>
            {portfolio.length === 0 ? (
              <div className="text-slate-500">No portfolio samples added.</div>
            ) : (
              <div className="space-y-1">
                {portfolio.slice(0, 3).map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-200 truncate flex items-center gap-1">
                      <FolderGit2 className="h-3 w-3 text-blue-400 shrink-0" />
                      {item.title}
                    </span>
                    {item.project_url && (
                      <a href={item.project_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline font-mono shrink-0">
                        Open →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {freelancer.bio && (
          <div className="p-3.5 rounded-md bg-[#070B14] border border-[#1E293B] space-y-1 text-xs">
            <div className="text-[10px] font-mono uppercase text-slate-400">Professional Bio Submitted</div>
            <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{freelancer.bio}</p>
          </div>
        )}
      </div>

      {/* STAGE 2 HEADER: Complete Activity & Earnings Chittha */}
      <div className="pt-2 border-t border-[#1E293B] flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
            Stage 2 · Account Lifecycle Ledger
          </span>
          <h2 className="text-sm font-bold text-white mt-0.5">
            Complete Proposals, Contracts, Withdrawals, Wallet &amp; Ledger Activity
          </h2>
        </div>
        {wallet && (
          <div className="text-xs font-mono px-3 py-1 rounded bg-[#0F172A] border border-[#1E293B] text-slate-300 flex items-center gap-2">
            <Wallet className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              Wallet ({wallet.currency || "INR"}):{" "}
              <strong className="text-emerald-400">
                {wallet.currency === "USD" ? "$" : "₹"}
                {(Number(wallet.available_balance_minor || 0) / 100).toFixed(2)}
              </strong>
              {" "}available ·{" "}
              {wallet.currency === "USD" ? "$" : "₹"}
              {(Number(wallet.pending_balance_minor || 0) / 100).toFixed(2)} pending
            </span>
          </div>
        )}
      </div>

      {/* Two Column Layout: Contracts & Verified Credentials */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Contracts Section */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-blue-400" />
              Contracts Awarded ({contracts.length})
            </h2>
            <span className="text-[10px] font-mono text-slate-400">
              {financialSummary.activeContractsCount} Active
            </span>
          </div>

          <div className="space-y-2.5">
            {contracts.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No contracts awarded to this talent profile.
              </div>
            ) : (
              contracts.map((c: any) => (
                <div
                  key={c.id}
                  className="p-3 bg-[#070B14] border border-[#1E293B] hover:border-slate-700 rounded-md space-y-1.5 text-xs transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white truncate max-w-xs">{c.title}</span>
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
                    <span>Client: {c.client?.company_name || c.client?.full_name || "Enterprise Client"}</span>
                    <span className="font-bold text-slate-200">
                      ${Number(c.total_amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} {c.currency}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[#1E293B]/60 text-[10px] font-mono">
                    <span className="text-slate-400 truncate max-w-[200px]">{c.id}</span>
                    <Link
                      href={`/super-admin/contracts/${c.id}`}
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-0.5"
                    >
                      Inspect Contract <ChevronRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Verified Credentials Section */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E293B] mb-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <Award className="h-4 w-4 text-amber-400" />
              Verified Credentials & Assessments ({certificates.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {certificates.length === 0 ? (
              <div className="py-6 text-center text-xs font-mono text-slate-400">
                No proctored verified certificates issued yet.
              </div>
            ) : (
              certificates.map((cert: any) => (
                <div
                  key={cert.id}
                  className="p-3 bg-[#070B14] border border-[#1E293B] rounded-md flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {cert.assessment?.title || "Workora Verified Assessment"}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Score: <span className="font-bold text-emerald-400">{cert.score}%</span> · Grade: {cert.grade}
                    </div>
                  </div>
                  <Link
                    href={`/verify/certificate/${cert.certificate_number || cert.id}`}
                    target="_blank"
                    className="px-2.5 py-1 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded text-[11px] font-mono transition-colors"
                  >
                    Verify Credential
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Contract Milestones & Financial Settlement Ledger */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg overflow-hidden shadow-sm">
        <div className="p-4 border-b border-[#1E293B] flex items-center justify-between">
          <div>
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-emerald-400" />
              Milestones & Settlement Ledger ({milestones.length})
            </h2>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Direct source for settled take-home earnings (95%) and active escrow custody
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#070B14] text-slate-300 border border-[#1E293B]">
            Platform Commission: 5% Retained
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0E1A] border-b border-[#1E293B] text-slate-400 font-mono uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3.5">Milestone Scope</th>
                <th className="py-2.5 px-3.5">Status & Settlement</th>
                <th className="py-2.5 px-3.5 text-right">Gross Client Settlement</th>
                <th className="py-2.5 px-3.5 text-right">Platform Fee (5%)</th>
                <th className="py-2.5 px-3.5 text-right">Freelancer Net (95%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] text-slate-300">
              {milestones.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400 font-mono">
                    No milestone deliverables on record for this freelancer.
                  </td>
                </tr>
              ) : (
                milestones.map((m: any) => {
                  const gross = Number(m.amount || 0);
                  const fee = gross * 0.05;
                  const net = gross * 0.95;
                  const isApproved = m.status === "approved";
                  const isSubmitted = m.status === "submitted";

                  return (
                    <tr key={m.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-white">{m.title}</div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          ID: {m.id}
                        </div>
                      </td>

                      <td className="py-3 px-3.5">
                        {isApproved ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                              <CheckCircle className="h-3 w-3" /> SETTLED & EARNED
                            </span>
                            {m.approved_at && (
                              <div className="text-[10px] font-mono text-slate-400">
                                Approved: {new Date(m.approved_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        ) : isSubmitted ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                              <Clock className="h-3 w-3" /> IN CLIENT REVIEW
                            </span>
                            <div className="text-[10px] font-mono text-slate-400">
                              Escrow held in custody
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-400 border border-slate-700">
                            {m.status}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3.5 text-right font-mono text-slate-200">
                        ${gross.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-3.5 text-right font-mono text-rose-400/90">
                        -${fee.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-400">
                        ${net.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Associated Platform Transactions */}
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg overflow-hidden shadow-sm">
        <div className="p-4 border-b border-[#1E293B] flex items-center justify-between">
          <div>
            <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5">
              <Receipt className="h-4 w-4 text-blue-400" />
              Related Financial & Escrow Transactions ({transactions.length})
            </h2>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Immutable ledger records tied to this freelancer&apos;s contracts, settlements, and disbursements
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0E1A] border-b border-[#1E293B] text-slate-400 font-mono uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3.5">Reference ID</th>
                <th className="py-2.5 px-3.5">Transaction Type</th>
                <th className="py-2.5 px-3.5">Description</th>
                <th className="py-2.5 px-3.5 text-right">Gross Amount</th>
                <th className="py-2.5 px-3.5 text-right">Ledger Status</th>
                <th className="py-2.5 px-3.5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] text-slate-300">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400 font-mono">
                    No transaction entries recorded for this talent account.
                  </td>
                </tr>
              ) : (
                transactions.map((t: any) => (
                  <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-3.5 font-mono font-medium text-blue-400">
                      {t.reference_id || t.id.slice(0, 8)}
                    </td>

                    <td className="py-3 px-3.5">
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-300 border border-slate-700">
                        {t.type}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 text-slate-300 max-w-sm truncate">
                      {t.description || "Platform settlement"}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-100">
                      ${Number(t.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} {t.currency || "USD"}
                    </td>

                    <td className="py-3 px-3.5 text-right">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono uppercase ${
                          t.status === "completed"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-[10px] text-slate-400">
                      {new Date(t.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Proposals / Bids & Withdrawals Chittha */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5 mb-3 pb-2 border-b border-[#1E293B]">
            <Send className="h-4 w-4 text-blue-400" />
            Submitted Proposals / Bids ({proposals.length})
          </h2>
          <div className="space-y-2">
            {proposals.length === 0 ? (
              <div className="py-5 text-center text-xs font-mono text-slate-400">
                No proposals submitted by this freelancer yet.
              </div>
            ) : (
              proposals.map((prop: any) => (
                <div
                  key={prop.id}
                  className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md flex items-center justify-between text-xs font-mono"
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-white font-semibold truncate">
                      {prop.project?.title || "Marketplace Project"}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Bid: ${Number(prop.proposed_rate || 0).toFixed(2)} {prop.currency || "USD"} ·{" "}
                      {new Date(prop.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[10px] uppercase bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                    {prop.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5 mb-3 pb-2 border-b border-[#1E293B]">
            <Star className="h-4 w-4 text-amber-400" />
            Withdrawals ({withdrawals.length}) &amp; Reviews ({reviews.length})
          </h2>
          <div className="space-y-2">
            {withdrawals.length === 0 && reviews.length === 0 ? (
              <div className="py-5 text-center text-xs font-mono text-slate-400">
                No payout withdrawal requests or reviews yet.
              </div>
            ) : (
              <>
                {withdrawals.map((w: any) => (
                  <div
                    key={w.id}
                    className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md flex items-center justify-between text-xs font-mono"
                  >
                    <div>
                      <div className="text-white font-semibold">Withdrawal Request</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(w.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-emerald-400 font-bold">
                        ${Number(w.amount || 0).toFixed(2)} {w.currency || "USD"}
                      </div>
                      <span className="text-[10px] uppercase text-slate-400">{w.status}</span>
                    </div>
                  </div>
                ))}
                {reviews.slice(0, 5).map((r: any) => (
                  <div
                    key={r.id}
                    className="p-2.5 bg-[#070B14] border border-[#1E293B] rounded-md flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-200 truncate">{r.title || r.contract?.title || "Review"}</span>
                    <span className="font-mono text-amber-400 font-bold shrink-0">{r.rating}/5 ★</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Skills Inventory & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Skills */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5 mb-3 pb-2 border-b border-[#1E293B]">
            <CheckCircle className="h-4 w-4 text-blue-400" />
            Skills Inventory ({skills.length})
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {skills.length === 0 ? (
              <div className="py-4 text-center text-xs font-mono text-slate-400 w-full">
                No technical skills tagged on this profile.
              </div>
            ) : (
              skills.map((s: any) => (
                <span
                  key={s.id}
                  className="px-2 py-0.5 rounded bg-[#070B14] text-slate-300 border border-[#1E293B] text-[11px] font-mono"
                >
                  {s.skill?.name || "Skill"}
                  {s.is_verified && <span className="ml-1 text-emerald-400">✓</span>}
                </span>
              ))
            )}
          </div>
        </div>

        {/* Audit History */}
        <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4">
          <h2 className="text-xs font-bold font-mono uppercase text-slate-200 flex items-center gap-1.5 mb-3 pb-2 border-b border-[#1E293B]">
            <History className="h-4 w-4 text-slate-400" />
            Administrative Audit History ({auditLogs.length})
          </h2>

          <div className="space-y-2">
            {auditLogs.length === 0 ? (
              <div className="py-4 text-center text-xs font-mono text-slate-400">
                No administrative interventions on record for this talent account.
              </div>
            ) : (
              auditLogs.map((log: any) => (
                <div
                  key={log.id}
                  className="p-2 bg-[#070B14] border border-[#1E293B] rounded text-xs font-mono flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-white">{log.action}</span>
                    {log.notes && (
                      <span className="text-slate-400 ml-2 italic">&quot;{log.notes}&quot;</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
