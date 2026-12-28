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
  title: "Safe Communication & Early Access Policy",
  description:
    "WEYVORA communication safety rules and permanent early-access exemption from payment and conversion restrictions.",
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
            WEYVORA Safe Communication &amp; Early Access Policy
          </h1>
          <p className="text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Protecting honest freelancers and clients with spam-resistant messaging during early access. Escrow, multi-currency settlements, and payment protection are unavailable during early access (Coming soon).
          </p>
          <div className="text-xs text-gray-400">
            Operated by Krishna Pandey, sole proprietor, KrissDevHub Technologies • Updated December 2026
          </div>
        </div>

        {/* Executive Summary Card */}
        <div className="rounded-2xl border border-blue-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#1B3A6B]" />
            1. Permanent Early Access Exemption (No Payment Restrictions)
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Escrow, multi-currency wallet settlement, and payment protection features are currently unavailable during early access (<strong>Coming soon</strong>). Consequently, <strong>all contracts and working relationships started during early access are permanently exempt from any conversion fee, any 24-month exclusivity rule, and any off-platform payment penalties.</strong>
          </p>
          <p className="text-xs text-gray-600 leading-relaxed">
            To prevent spam and phishing prior to contract acceptance, pre-contract project inquiries, proposals, and initial messaging remain protected by automated contact masking before an agreement is formed. Once a contract is accepted, clients and freelancers may coordinate and settle payments independently outside WEYVORA without penalty or fee. Any future platform fee structure will be announced before it applies.
          </p>
        </div>

        {/* Allowed vs Prohibited Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Permitted */}
          <div className="rounded-2xl border border-green-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Permitted Channels &amp; Early Access Terms
            </div>
            <ul className="space-y-3 text-xs text-gray-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>WEYVORA Messaging Workspace:</strong> Structured discussions and milestone status tracking between clients and talent.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Formal Proposal Workflow:</strong> Defining deliverables, timelines, and rates through system forms.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Independent Early-Access Settlements:</strong> Paying and receiving funds outside WEYVORA for contracts formed during early access, permanently free of platform penalties.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Escrow Milestone Protection:</strong> Coming soon (unavailable during early access).
                </span>
              </li>
            </ul>
          </div>

          {/* Prohibited */}
          <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
              <XCircle className="h-5 w-5 text-red-600" />
              Pre-Contract Anti-Spam Rules
            </div>
            <ul className="space-y-3 text-xs text-gray-600">
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Pre-Contract Solicitation Spam:</strong> Broadcasting unsolicited emails, phone numbers, WhatsApp, or Telegram handles across open listings prior to contract formation.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Unlogged External Links Before Acceptance:</strong> Sending unverified external meeting or phishing links prior to accepting a formal proposal.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Obfuscated Spam Filters:</strong> Intentionally obfuscating unsolicited mass-outreach contact strings to bypass anti-spam filters.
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
            3. Pre-Contract Spam Enforcement
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            While off-platform payments are never penalized during early access, persistent unsolicited spam or abusive pre-contract contact harvesting is subject to moderation:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
              <span className="font-bold text-amber-700 block">Tier 1: Automated Masking</span>
              <p className="text-gray-500 text-[11px] leading-relaxed">
                Unintended pre-contract contact details are masked automatically before delivery.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
              <span className="font-bold text-orange-700 block">Tier 2: Temporary Messaging Limit</span>
              <p className="text-gray-500 text-[11px] leading-relaxed">
                Repeated mass-spam solicitation may pause outbound messaging during review.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-2">
              <span className="font-bold text-red-700 block">Tier 3: Account Removal</span>
              <p className="text-gray-500 text-[11px] leading-relaxed">
                Fraud, impersonation, or phishing leads to account termination.
              </p>
            </div>
          </div>
        </div>

        {/* Early Access Permanent Exemption */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-700" />
            4. Early Access Exemption &amp; Future Fees
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Contracts and relationships started during early access are <strong>permanently exempt</strong> from conversion fees, any 24-month restriction, and off-platform payment penalties. When payment and escrow systems launch in a future release, applicable platform fees and terms will be announced beforehand.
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

