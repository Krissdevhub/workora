import Link from "next/link";
import {
  Briefcase,
  Award,
  ShieldCheck,
  CreditCard,
  Search,
  ChevronRight,
} from "lucide-react";

export const metadata = {
  title: "Help Center | Workora",
  description:
    "Find answers to common questions about hiring, skill assessments, milestone approvals, platform commissions, and account verification on Workora.",
};

const HELP_CATEGORIES = [
  {
    title: "Client Hiring & Contracts",
    icon: Briefcase,
    topics: [
      "How to create a detailed project specification",
      "Fixed-price vs. Hourly milestones explained",
      "How to invite verified talent directly",
      "Releasing payments and approving work",
    ],
  },
  {
    title: "Skill Verification & Tests",
    icon: Award,
    topics: [
      "Rules and proctoring during assessment sessions",
      "What happens if an assessment disconnects?",
      "30-day retake cooldown policies",
      "How to share your verified certificate on LinkedIn",
    ],
  },
  {
    title: "Freelancer Earnings & Ledger",
    icon: CreditCard,
    topics: [
      "How the 5% platform commission is computed",
      "Viewing your internal ledger balance",
      "Withdrawal request workflows",
      "Multi-currency exchange transparency",
    ],
  },
  {
    title: "Account Security & Verification",
    icon: ShieldCheck,
    topics: [
      "Mandatory profile onboarding steps",
      "Identity verification document guidelines",
      "Two-factor authentication setup",
      "Dispute mediation and milestone escalation",
    ],
  },
];

export default function HelpCenterPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-workora max-w-2xl text-center space-y-4">
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block">
            Support Resources
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
            Workora Help Center
          </h1>
          <p className="text-sm text-gray-500 leading-relaxed">
            Everything you need to navigate project collaboration, skill verification, and milestone escrow.
          </p>

          <div className="pt-2 max-w-md mx-auto">
            <div className="relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search articles (e.g. milestones, commission, certificates)..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 shadow-xs"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="container-workora py-12 max-w-4xl">
        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          {HELP_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.title} className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h2 className="text-base font-bold text-gray-900">{cat.title}</h2>
                </div>

                <ul className="space-y-2 text-xs text-gray-600">
                  {cat.topics.map((t) => (
                    <li key={t}>
                      <Link
                        href="/faq"
                        className="flex items-center justify-between hover:text-blue-700 transition-colors py-1 group"
                      >
                        <span>{t}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-blue-700" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Still Need Help Box */}
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-8 text-center space-y-2">
          <h3 className="text-base font-bold text-gray-900">Can’t find what you need?</h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Our support desk is ready to assist with project milestones, assessments, and verification questions.
          </p>
          <div className="pt-2">
            <Link
              href="/contact"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              Contact Support Team →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
