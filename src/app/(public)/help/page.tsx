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
  title: "Help Center",
  description:
    "Find answers to common questions about hiring, skill assessments, early access status, and account onboarding on WEYVORA.",
};

const HELP_CATEGORIES = [
  {
    title: "Client Hiring & Contracts",
    icon: Briefcase,
    topics: [
      { label: "Posting projects and hiring during early access", href: "/faq#free-posting" },
      { label: "Escrow and payment protection (Coming soon)", href: "/faq#escrow-status" },
      { label: "Early access fee & commission policy", href: "/faq#platform-commission" },
    ],
  },
  {
    title: "Skill Verification & Tests",
    icon: Award,
    topics: [
      { label: "Rules and proctoring during assessment sessions", href: "/faq#proctored-assessments" },
      { label: "7-day retake cooldown policies", href: "/faq#retake-cooldown" },
      { label: "How certificate verification works", href: "/faq#certificate-verification" },
    ],
  },
  {
    title: "Wallets, Withdrawals & Currency",
    icon: CreditCard,
    topics: [
      { label: "Withdrawals & wallets (Coming soon)", href: "/faq#withdrawals" },
      { label: "Multi-currency support (Coming soon)", href: "/faq#multi-currency" },
    ],
  },
  {
    title: "Account Policies & Safety",
    icon: ShieldCheck,
    topics: [
      { label: "Safe communications & early access policy", href: "/terms#anti-circumvention" },
      { label: "Community standards of conduct", href: "/guidelines" },
    ],
  },
];

export default function HelpCenterPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-weyvora max-w-2xl text-center space-y-4">
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block">
            Support Resources
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
            WEYVORA Help Center
          </h1>
          <p className="text-sm text-gray-500 leading-relaxed">
            Answers for project collaboration, timed skill tests, and early access features. Escrow, multi-currency wallet, and payment protection are currently <strong>Coming soon</strong>.
          </p>
        </div>
      </div>

      <div className="container-weyvora py-12 max-w-4xl">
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
                    <li key={t.label}>
                      <Link
                        href={t.href}
                        className="flex items-center justify-between hover:text-blue-700 transition-colors py-1 group"
                      >
                        <span>{t.label}</span>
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
