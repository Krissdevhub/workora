import Link from "next/link";
import { ChevronDown, HelpCircle, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Frequently Asked Questions",
  description:
    "Common questions regarding WEYVORA marketplace operations, skill tests, and early access feature availability.",
};

const FAQS = [
  {
    category: "Marketplace & Hiring",
    items: [
      {
        id: "escrow-status",
        q: "Are escrow and payment protection active right now?",
        a: "Coming soon: escrow, multi-currency wallet funding, and payment protection are unavailable during early access. Clients and freelancers can track milestone deliverables on WEYVORA while handling payments independently outside WEYVORA.",
      },
      {
        id: "free-posting",
        q: "Is it completely free to post a project and apply?",
        a: "Yes. Posting a project and submitting proposals on WEYVORA are free during early access.",
      },
      {
        id: "platform-commission",
        q: "Does WEYVORA charge a platform commission during early access?",
        a: "No platform commission applies to early-access contracts because platform wallet and payment processing are unavailable (Coming soon). Future platform fees will be announced before they apply.",
      },
    ],
  },
  {
    category: "Skill Assessments & Certifications",
    items: [
      {
        id: "proctored-assessments",
        q: "How are skill assessments proctored?",
        a: "Assessments feature strict timed durations, randomized question pools, and active session monitoring in one sitting.",
      },
      {
        id: "certificate-verification",
        q: "Can a client look up my skill certificate?",
        a: "Yes. Every passed assessment includes a unique certificate identifier and public URL (/verify/certificate/[id]) displaying the candidate name, actual score, Skill test passed status, and issue date without requiring an account.",
      },
      {
        id: "retake-cooldown",
        q: "What happens if I fail or want to retake a verified assessment?",
        a: "If you score below 70%, your result remains private and will not appear on your public profile. Verified assessment mode enforces a 7-day retake cooldown from when the attempt starts (Practice Mode has no cooldown).",
      },
    ],
  },
  {
    category: "Financials & Withdrawals",
    items: [
      {
        id: "withdrawals",
        q: "How do withdrawals and wallets work?",
        a: "Coming soon: Client Wallets, Freelancer Wallets, withdrawals, and payment processing are disabled during early access (`WALLET_ENABLED=false`). Existing historical records are preserved read-only.",
      },
      {
        id: "multi-currency",
        q: "Is multi-currency settlement supported?",
        a: "Coming soon: Multi-currency escrow and settlement will be introduced when payment processing is enabled. During early access, payment arrangements are handled outside WEYVORA.",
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
              Clear answers about early access workflows, skill tests, and upcoming payment features.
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
                  <div
                    key={item.q}
                    id={item.id}
                    className="rounded-xl border border-gray-200 p-5 bg-white shadow-xs scroll-mt-24"
                  >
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
