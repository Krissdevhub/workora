import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Terms of Service | Workora Legal",
  description: "Official Terms of Service governing the use of Workora marketplace, skill verification services, and financial accounting ledger.",
};

export default function TermsPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-workora max-w-3xl">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
            Legal Terms
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Terms of Service
          </h1>
          <p className="text-xs text-gray-400 mt-1">Effective Date: November 05, 2026 • Version 3.2</p>
        </div>
      </div>

      <div className="container-workora max-w-3xl py-12">
        <div className="rounded-xl border border-gray-200 bg-white p-6 sm:p-10 space-y-8 text-xs sm:text-sm text-gray-600 leading-relaxed shadow-xs">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">1. Agreement to Terms</h2>
            <p>
              By accessing or using Workora (&ldquo;the Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not register, post projects, submit proposals, or take skill assessments.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">2. Account Registration &amp; Role Eligibility</h2>
            <p>
              Users must be at least 18 years old to create an account. You agree to provide accurate, complete information during onboarding. Workora provides two primary participant roles: Client (hirer) and Freelancer (service provider). Impersonation or false credential attribution is strictly prohibited and results in immediate account termination.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">3. Project Contracts &amp; Milestones</h2>
            <p>
              When a Client accepts a Freelancer proposal, an independent contractor agreement is established directly between Client and Freelancer. Workora acts as an intermediary technology platform providing milestone accounting, messaging, and dispute facilitation. All work delivered must strictly adhere to the project scope and agreed milestones.
            </p>
          </section>

          {/* Section 4: Anti-Circumvention Policy */}
          <section className="space-y-3 p-5 rounded-xl bg-blue-50/40 border border-blue-200">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1B3A6B] uppercase tracking-wider">
              <ShieldAlert className="h-4 w-4 text-[#1B3A6B]" />
              4. Anti-Circumvention Policy &amp; Safe Communications
            </div>
            <p>
              All communications, discussions, interviews, and fee negotiations between clients and freelancers must take place strictly within the Workora platform. Direct sharing of personal contact information (including email addresses, phone numbers, WhatsApp, Telegram, personal social media profiles, or external video meeting links) prior to an active, funded contract is strictly prohibited.
            </p>
            <p>
              Workora employs real-time automated detection to identify and mask personal contact information in messages, proposals, and project specifications. Users attempting to circumvent the platform to avoid service fees or conduct unmonitored business will be subject to account suspension, forfeiture of escrow protection, and permanent blacklisting.
            </p>
            <div className="pt-2">
              <Link
                href="/anti-circumvention"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B3A6B] hover:underline"
              >
                Read the Complete Anti-Circumvention Policy &amp; Conversion Terms <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">5. Fees &amp; 5% Platform Commission</h2>
            <p>
              Registration, project posting, and standard proposal submissions are governed by your selected membership plan. Upon successful client approval of any funded milestone or project completion, Workora deducts a standard five percent (5.0%) platform commission from the gross transaction value. Internal ledger balances reflect net payable amounts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">6. Financial Ledger &amp; Regulatory Disclosure</h2>
            <p>
              Internal ledger balances maintained within user dashboards represent platform accounting credits and are not bank accounts or stored-value currency. Actual deposit, escrow, and withdrawal functions are processed exclusively through authorized, regulated third-party payment gateways.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">7. Skill Assessment Integrity</h2>
            <p>
              Users taking Workora skill evaluations agree not to use unauthorized assistance, proxy test takers, automated scrapers, or generative tooling during proctored sessions. Any fraudulent attempt will result in certificate revocation and permanent exclusion from the platform.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">8. Limitation of Liability</h2>
            <p>
              Workora is not liable for indirect, incidental, or consequential damages resulting from project disputes, service disruptions, or communication failures between users.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
