import Link from "next/link";
import { ChevronDown, HelpCircle, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Frequently Asked Questions | WEYVORA",
  description:
    "Common questions regarding WEYVORA's marketplace operations, skill tests, milestone security, and 5% platform fees.",
};

const FAQS = [
  {
    category: "Marketplace & Hiring",
    items: [
      {
        q: "How does WEYVORA protect clients from incomplete work?",
        a: "WEYVORA uses a milestone-based architecture. Clients fund milestones in advance, but funds are only released to the freelancer's payable balance after the client reviews and approves the deliverable. Revisions can be requested directly in the milestone workspace.",
      },
      {
        q: "Is it completely free to post a project?",
        a: "Yes. Posting a project on WEYVORA is 100% free with zero upfront charges. Clients only pay the agreed contract budget when funding milestones.",
      },
      {
        q: "What is the platform commission rate?",
        a: "WEYVORA charges an industry-low 5% commission on successfully completed project transactions. For example, on a $1,000 project milestone, $50 is retained as platform commission, and $950 is credited to the freelancer.",
      },
    ],
  },
  {
    category: "Skill Assessments & Certifications",
    items: [
      {
        q: "How are skill assessments proctored?",
        a: "Assessments feature strict timed durations, dynamically randomized question pools from verified test banks, and active session monitoring to ensure test integrity. Each test must be completed in one sitting.",
      },
      {
        q: "Can a client independently verify my certificate?",
        a: "Yes. Every certificate includes a unique verification identifier (e.g. CERT-V491A) and a public URL (/verify/certificate/[id]) that displays candidate name, test score, rank, and date of issue without requiring an account.",
      },
      {
        q: "What happens if I fail an assessment?",
        a: "If you score below 70%, your test result remains private and will never appear on your public profile. You may retake the assessment after a 30-day preparation cooldown.",
      },
    ],
  },
  {
    category: "Financials & Withdrawals",
    items: [
      {
        q: "How do withdrawals work?",
        a: "Once a milestone is approved by your client, your earnings are credited to your WEYVORA internal ledger. When payment gateway integrations are activated in your jurisdiction, you can request withdrawals directly to your verified bank or payment method.",
      },
      {
        q: "Which currencies are supported?",
        a: "WEYVORA's multi-currency architecture supports USD, EUR, GBP, INR, AUD, CAD, SGD, AED, and JPY for project budgeting, proposals, and milestone accounting.",
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-weyvora">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block">
              Knowledge Base
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
              Frequently Asked Questions
            </h1>
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
              Clear answers about project workflows, proctored assessments, and the fair 5% platform fee.
            </p>
          </div>
        </div>
      </div>

      <div className="container-weyvora py-12 max-w-3xl">
        <div className="space-y-10">
          {FAQS.map((section) => (
            <div key={section.category} className="space-y-4">
              <h2 className="text-base font-bold text-gray-900 pb-2 border-b border-gray-200">
                {section.category}
              </h2>

              <div className="space-y-3">
                {section.items.map((item) => (
                  <div key={item.q} className="rounded-xl border border-gray-200 p-5 bg-white shadow-xs">
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">
                      {item.q}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Help */}
        <div className="mt-12 text-center text-xs text-gray-500">
          Have a question not listed here?{" "}
          <Link href="/contact" className="text-blue-700 font-semibold hover:underline">
            Contact our support team
          </Link>
        </div>
      </div>
    </div>
  );
}
