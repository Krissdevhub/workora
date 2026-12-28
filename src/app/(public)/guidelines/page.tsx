import Link from "next/link";
import { CheckCircle2, XCircle, ShieldAlert, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Community Guidelines",
  description: "WEYVORA's standards for professional communication, project integrity, and truthful credentials.",
};

export default function GuidelinesPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-weyvora max-w-3xl">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
            Standards of Conduct
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Community Guidelines
          </h1>
          <p className="text-xs text-gray-400 mt-1">Effective Date: November 05, 2026 • Version 3.2</p>
        </div>
      </div>

      <div className="container-weyvora max-w-3xl py-12">
        <div className="rounded-xl border border-gray-200 bg-white p-6 sm:p-10 space-y-8 text-xs sm:text-sm text-gray-600 leading-relaxed shadow-xs">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              Core Principles of Professionalism
            </h2>
            <p>
              WEYVORA is an international platform designed for high-caliber collaboration. Every participant—whether hiring or executing projects—is held to the highest standard of accountability.
            </p>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-bold text-green-700 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Expected Professional Behaviors
            </h3>
            <ul className="space-y-2 pl-2 text-gray-600">
              <li>• Provide clear, objective milestone acceptance criteria before initiating work.</li>
              <li>• Honor agreed timelines, deliverable specifications, and responsiveness standards.</li>
              <li>• Submit truthful credentials, genuine portfolio items, and unassisted assessment attempts.</li>
              <li>• Maintain polite, professional, and respectful discourse across all project chats.</li>
              <li>• Keep pre-contract project discussions and milestone status updates clear and honest on WEYVORA.</li>
            </ul>
          </section>

          <section className="space-y-4 pt-4 border-t border-gray-100">
            <h3 className="text-sm font-bold text-red-700 flex items-center gap-2">
              <XCircle className="h-4 w-4" /> Strictly Prohibited Conduct
            </h3>
            <ul className="space-y-2 pl-2 text-gray-600">
              <li>• Sending unsolicited bulk contact spam (emails, phone numbers, Telegram, WhatsApp) prior to contract acceptance.</li>
              <li>• Submitting automated, generative, or bulk spam proposals to project postings.</li>
              <li>• Cheating, reverse-engineering, or sharing questions from proctored assessments.</li>
              <li>• Discrimination, harassment, or abusive behavior based on nationality, gender, or race.</li>
              <li>• Directing users to phishing or unverified external links prior to contract acceptance.</li>
            </ul>
          </section>

          {/* Cross reference box */}
          <section className="p-5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1B3A6B]">
              <ShieldAlert className="h-4 w-4 text-[#1B3A6B]" />
              Safe Communications &amp; Early Access Policy
            </div>
            <p className="text-xs text-blue-900 leading-relaxed">
              Escrow and platform payment features are unavailable during early access (coming soon). Contracts and relationships started during early access are permanently exempt from conversion fees, any 24-month restriction, and off-platform payment penalties.
            </p>
            <div className="pt-1">
              <Link
                href="/anti-circumvention"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B3A6B] hover:underline"
              >
                View Safe Communication &amp; Early Access Policy <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
