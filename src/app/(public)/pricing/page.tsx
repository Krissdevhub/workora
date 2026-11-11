import Link from "next/link";
import {
  CheckCircle2,
  Percent,
  Sparkles,
  ShieldCheck,
  Award,
  ArrowRight,
  HelpCircle,
} from "lucide-react";

export const metadata = {
  title: "Pricing & Fees | Workora",
  description:
    "Free registration, free project posting, zero bidding fees, and an industry-low 5% platform fee on completed milestones. Keep 95% of your earnings.",
};

export default function PricingPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-workora">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block">
              Transparent Model
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
              Honest 5% Pricing. No Gimmicks.
            </h1>
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
              No subscription traps, no connect tokens, and no 20% platform cuts. Workora only charges 5% upon approved milestone delivery.
            </p>
          </div>
        </div>
      </div>

      <div className="container-workora py-12">
        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16 max-w-4xl mx-auto">
          {/* For Freelancers */}
          <div className="rounded-xl border border-gray-200 bg-white p-8 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full">
                  Freelancers & Talent
                </span>
                <span className="text-xs text-gray-400">100% Free Signup</span>
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-1">Independent Professional</h2>
              <p className="text-xs text-gray-500 mb-6">
                Take proctored assessments, bid on projects, and build a verified global reputation.
              </p>

              <div className="mb-6 p-4 rounded-lg bg-gray-50 border border-gray-150">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-gray-900">5%</span>
                  <span className="text-xs text-gray-500 font-medium">on approved milestones</span>
                </div>
                <p className="text-xs text-green-700 font-semibold mt-1">
                  You keep 95% of your contract value.
                </p>
              </div>

              <ul className="space-y-3 text-xs text-gray-600 mb-8">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Free registration and public profile</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Zero bidding fees (No paid "connects")</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Free access to proctored skill tests</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Verifiable certificate with QR verification</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Direct client messaging and file delivery</span>
                </li>
              </ul>
            </div>

            <Link
              href="/signup?role=freelancer"
              className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer text-center"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              Join as Freelancer Free
            </Link>
          </div>

          {/* For Clients */}
          <div className="rounded-xl border border-gray-200 bg-white p-8 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  Clients & Companies
                </span>
                <span className="text-xs text-gray-400">100% Free Signup</span>
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-1">Hiring Organizations</h2>
              <p className="text-xs text-gray-500 mb-6">
                Post projects, review certified candidates, and manage contracts via milestones.
              </p>

              <div className="mb-6 p-4 rounded-lg bg-gray-50 border border-gray-150">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-gray-900">0%</span>
                  <span className="text-xs text-gray-500 font-medium">to post & search</span>
                </div>
                <p className="text-xs text-blue-700 font-semibold mt-1">
                  Free project listings. Zero client posting charges.
                </p>
              </div>

              <ul className="space-y-3 text-xs text-gray-600 mb-8">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Post unlimited fixed-price and hourly jobs</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Inspect verified assessment scores & ranks</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Direct talent invitations and shortlisting</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Milestone review cycles and escrow security</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span>Multi-currency invoicing (USD, EUR, GBP, INR, etc.)</span>
                </li>
              </ul>
            </div>

            <Link
              href="/signup?role=client"
              className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg text-xs font-semibold text-gray-800 bg-white border border-gray-300 hover:bg-gray-50 transition-colors cursor-pointer text-center"
            >
              Post a Project Free
            </Link>
          </div>
        </div>

        {/* Optional Add-Ons */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 md:p-8 mb-16 max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4.5 w-4.5 text-blue-700" />
            <h3 className="text-base font-bold text-gray-900">Optional Add-Ons</h3>
          </div>
          <p className="text-xs text-gray-500 mb-6">
            Transparent upgrades designed to accelerate discovery without paywalling core workflows.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-600">
            <div className="p-4 rounded-lg bg-gray-50 border border-gray-150">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-gray-900 text-sm">Featured Project Listing</span>
                <span className="font-bold text-blue-700">$29 / project</span>
              </div>
              <p className="text-gray-500 leading-relaxed">
                Highlights your job post on category banners and top search results for 14 days, yielding faster proposals.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-gray-50 border border-gray-150">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-gray-900 text-sm">Verified Enterprise Badge</span>
                <span className="font-bold text-green-700">Complimentary</span>
              </div>
              <p className="text-gray-500 leading-relaxed">
                Business identity and document verification by our compliance team to establish corporate trust.
              </p>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-2xl mx-auto space-y-4">
          <h3 className="text-lg font-bold text-gray-900 text-center mb-6">
            Frequently Asked Pricing Questions
          </h3>

          <div className="rounded-xl border border-gray-200 p-5 bg-white">
            <h4 className="text-sm font-bold text-gray-900 mb-1">
              How does Workora calculate the 5% commission?
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              When a client approves a milestone of $500, Workora retains $25 (5%) to cover assessment proctoring, infrastructure, and credential registry. The freelancer receives $475 in their ledger balance.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-5 bg-white">
            <h4 className="text-sm font-bold text-gray-900 mb-1">
              Are there any hidden withdrawal charges or foreign exchange markups?
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              No. Workora does not mark up conversion rates. Any bank transfer or intermediary network fees from regulated processors are passed through transparently without markup.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-5 bg-white">
            <h4 className="text-sm font-bold text-gray-900 mb-1">
              Are skill assessments completely free for freelancers?
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              Yes, all standard foundational and intermediate skill evaluations (Next.js, Python, Figma, SQL, etc.) are 100% free with a 30-day cooldown between retakes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
