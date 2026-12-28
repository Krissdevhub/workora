import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Terms of Service",
  description: "Terms of Service governing the use of WEYVORA marketplace and skill test services.",
};

export default function TermsPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-weyvora max-w-3xl">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
            Legal Terms
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Terms of Service
          </h1>
          <p className="text-xs text-gray-400 mt-1">Effective Date: November 05, 2026 • Version 3.2</p>
        </div>
      </div>

      <div className="container-weyvora max-w-3xl py-12">
        <div className="rounded-xl border border-gray-200 bg-white p-6 sm:p-10 space-y-8 text-xs sm:text-sm text-gray-600 leading-relaxed shadow-xs">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
            <p className="font-bold">Early Access &amp; Operator Notice</p>
            <p>
              WEYVORA is operated by Krishna Pandey, sole proprietor, KrissDevHub Technologies. During early access, platform escrow, multi-currency wallet settlement, and payment protection are unavailable (<strong>Coming soon</strong>). Contracts and working relationships initiated during early access are permanently exempt from conversion fees, any 24-month off-platform exclusivity restriction, and off-platform payment penalties.
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">1. Agreement to Terms</h2>
            <p>
              By accessing or using WEYVORA (&ldquo;the Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), operated by Krishna Pandey, sole proprietor, KrissDevHub Technologies, you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not register, post projects, submit proposals, or take skill assessments.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">2. Account Registration &amp; Role Eligibility</h2>
            <p>
              Users must be at least 18 years old to create an account. You agree to provide accurate, complete information during onboarding. WEYVORA provides two primary participant roles: Client (hirer) and Freelancer (service provider). Impersonation or false credential attribution is strictly prohibited and results in immediate account termination.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">3. Project Contracts &amp; Milestones</h2>
            <p>
              When a Client accepts a Freelancer proposal, an independent contractor agreement is established directly between Client and Freelancer. During early access, WEYVORA provides project discovery, workspace messaging, and milestone status tracking only; all financial settlement and any payment arrangements happen independently outside WEYVORA.
            </p>
          </section>

          {/* Section 4: Anti-Circumvention Policy */}
          <section id="anti-circumvention" className="space-y-3 p-5 rounded-xl bg-blue-50/40 border border-blue-200 scroll-mt-24">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1B3A6B] uppercase tracking-wider">
              <ShieldAlert className="h-4 w-4 text-[#1B3A6B]" />
              4. Safe Communications &amp; Early Access Exemption
            </div>
            <p>
              Pre-contract discussions, interviews, and fee discussions conducted on WEYVORA are protected by automated contact masking to reduce unsolicited spam prior to contract acceptance.
            </p>
            <p>
              Because escrow, wallet settlement, and payment protection are unavailable during early access (coming soon), WEYVORA does not require clients or freelancers to route payments through the platform during early access. All contracts and relationships started during early access are permanently exempt from the conversion fee, the 24-month non-circumvention rule, and any off-platform payment penalties.
            </p>
            <div className="pt-2">
              <Link
                href="/anti-circumvention"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B3A6B] hover:underline"
              >
                Read the Platform Communications &amp; Early Access Policy <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">5. Platform Fees &amp; Early Access Billing</h2>
            <p>
              Account registration, project posting, and proposal submissions during early access are free. Wallet top-ups, escrow funding, multi-currency wallet features, and payment protection are unavailable during early access (coming soon). No platform commission or fee applies to early-access engagements; future platform fees and effective dates will be clearly announced before they apply.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">6. Financial Ledger &amp; Early Access Unavailability Disclosure</h2>
            <p>
              Wallet deposits, escrow funding, multi-currency settlement, and withdrawals are currently disabled during early access and are not active financial or stored-value services. When enabled in a future release after required approvals, any live fund flows will be processed exclusively through authorized third-party payment providers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">7. Skill Assessment Integrity</h2>
            <p>
              Users taking WEYVORA skill evaluations agree not to use unauthorized assistance, proxy test takers, automated scrapers, or generative tooling during proctored sessions. Any fraudulent attempt will result in certificate revocation and permanent exclusion from the platform.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">8. Limitation of Liability</h2>
            <p>
              WEYVORA is not liable for indirect, incidental, or consequential damages resulting from project disputes, service disruptions, or communication failures between users.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
