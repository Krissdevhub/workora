import Link from "next/link";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Lock,
  MessageSquare,
  FileCheck2,
  DollarSign,
  Scale,
  CheckCircle2,
  XCircle,
} from "lucide-react";

export const metadata = {
  title: "Anti-Circumvention & Safe Communication Policy | WEYVORA",
  description:
    "Learn about WEYVORA's strict on-platform communication policy, contact masking rules, escrow safety protections, and non-circumvention terms.",
};

export default function AntiCircumventionPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-[#1B3A6B]">
            <ShieldAlert className="h-4 w-4 text-[#1B3A6B]" /> Platform Integrity &amp; Safety Standard
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            WEYVORA Anti-Circumvention Policy
          </h1>
          <p className="text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Protecting honest freelancers and clients by ensuring all communications, contract formations, and financial settlements remain transparently secured through WEYVORA Escrow.
          </p>
          <div className="text-xs text-gray-400">
            Last Updated: November 5, 2026 • Policy Version 3.2
          </div>
        </div>

        {/* Executive Summary Card */}
        <div className="rounded-2xl border border-blue-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#1B3A6B]" />
            1. Core Principle &amp; 24-Month Non-Circumvention Rule
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            For 24 months from the date of first contact, interview, or interaction on WEYVORA, all clients and freelancers agree to conduct all professional communications, contract negotiations, deliverable exchanges, and payment settlements exclusively through the WEYVORA platform.
          </p>
          <p className="text-xs text-gray-600 leading-relaxed">
            Circumventing the WEYVORA platform by soliciting off-platform payments or redirecting clients or freelancers to external contact rails (direct bank transfers, cryptocurrency addresses, PayPal, WhatsApp, Telegram, or personal emails) violates the WEYVORA Terms of Service and voids all escrow payment guarantees.
          </p>
        </div>

        {/* Allowed vs Prohibited Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Permitted */}
          <div className="rounded-2xl border border-green-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Permitted &amp; Protected Channels
            </div>
            <ul className="space-y-3 text-xs text-gray-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>WEYVORA Messaging Workspace:</strong> End-to-end audit-logged discussions between clients and talent.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Formal Proposal Workflow:</strong> Defining deliverables, rates, and milestone schedules through system forms.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>In-Platform File Attachments:</strong> Sharing documents (PDF, DOCX, ZIP, PNG) directly within contract threads.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Escrow Milestone Releases:</strong> Funding and approving deliverables through WEYVORA&apos;s secured financial ledger.
                </span>
              </li>
            </ul>
          </div>

          {/* Prohibited */}
          <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
              <XCircle className="h-5 w-5 text-red-600" />
              Strictly Prohibited Circumvention Actions
            </div>
            <ul className="space-y-3 text-xs text-gray-600">
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Sharing Direct Contact Information:</strong> Exchanging emails, phone numbers, WhatsApp, Telegram, or WeChat IDs prior to a funded contract.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>External Meeting Bypass:</strong> Directing users to unrecorded Zoom, Google Meet, Teams, or Calendly links without logging.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Off-Platform Invoicing &amp; Cash:</strong> Paying through Wire, Zelle, Wise, PayPal, Crypto, or cash outside WEYVORA escrow.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Obfuscated Information:</strong> Using creative spelling, spaced numbers, or encoded patterns to bypass security filters.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Real-Time Detection & Automated Masking */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-700" />
            2. Real-Time Contact Masking &amp; Algorithmic Compliance
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            WEYVORA employs real-time server-side content inspection on all messages, project descriptions, and proposal submissions. Any detected phone numbers, email addresses, WhatsApp handles, Telegram usernames, or external video call booking links are automatically redacted with <code>***</code> before broadcast to the recipient.
          </p>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Audit Logging:</strong> Every automated masking event is committed to the platform security ledger with timestamp, sender identity, and violation category. Repeated attempts to bypass detection trigger automated account review by the Trust &amp; Safety Compliance team.
            </div>
          </div>
        </div>

        {/* Enforcement & Penalties */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Scale className="h-5 w-5 text-purple-700" />
            3. Enforcement &amp; Violation Penalties
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Failure to adhere to the Anti-Circumvention Policy undermines marketplace security and forfeits platform protections. Violations result in progressive administrative actions:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
              <span className="font-bold text-amber-700 block">Tier 1: Formal Warning</span>
              <p className="text-gray-500 text-[11px] leading-relaxed">
                First-time inadvertent contact sharing. Content is masked, and the sender receives a policy notification banner.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
              <span className="font-bold text-orange-700 block">Tier 2: Feature Suspension</span>
              <p className="text-gray-500 text-[11px] leading-relaxed">
                Persistent circumvention attempts. Messaging, proposal submission, and bidding capabilities are locked for 14 to 30 days.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
              <span className="font-bold text-red-700 block">Tier 3: Permanent Ban</span>
              <p className="text-gray-500 text-[11px] leading-relaxed">
                Severe or intentional off-platform payment routing. Permanent termination of account, forfeiture of platform rating, and blacklisting.
              </p>
            </div>
          </div>
        </div>

        {/* Enterprise Conversion Opt-Out */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-700" />
            4. Enterprise Conversion &amp; Direct Engagement Fee
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            If a client and freelancer wish to transition to a direct, off-platform working relationship within the 24-month period, they may do so legitimately through the <strong>WEYVORA Enterprise Conversion Program</strong> by paying a one-time transition fee equal to 12% of estimated first-year compensation or $2,500 (whichever is greater), thereby releasing both parties from non-circumvention restrictions.
          </p>
        </div>

        {/* Actions CTA */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-[#1B3A6B] to-[#152e55] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-sm">Need clarification or need to report a violation?</h3>
            <p className="text-xs text-blue-150 mt-0.5">
              Contact our Trust &amp; Safety Compliance specialists anytime.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/contact"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-white text-[#1B3A6B] hover:bg-gray-100 transition-colors"
            >
              Contact Compliance
            </Link>
            <Link
              href="/guidelines"
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white border border-white/30 hover:bg-white/10 transition-colors"
            >
              Community Guidelines
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

