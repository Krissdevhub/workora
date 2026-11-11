import Link from "next/link";
import {
  Briefcase,
  Award,
  CheckCircle2,
  ShieldCheck,
  Percent,
  Clock,
  ArrowRight,
  Coins,
  FileCheck2,
} from "lucide-react";

export const metadata = {
  title: "How It Works | Workora",
  description:
    "Learn how Workora connects businesses with pre-verified talent through proctored assessments, milestone contracts, and a fair 5% platform fee.",
};

export default function HowItWorksPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-workora">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block">
              Transparent Commerce
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
              How Workora Works
            </h1>
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
              We replaced resume inflation with proctored skill assessments and high-trust milestone escrow.
            </p>
          </div>
        </div>
      </div>

      <div className="container-workora py-12">
        {/* 5% Transparency Banner */}
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-6 md:p-8 mb-16 max-w-3xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div
                className="h-11 w-11 rounded-lg text-white flex items-center justify-center shrink-0 font-bold"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                <Percent className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">The 5% Fair Commission Standard</h3>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Legacy platforms routinely deduct 20%. Workora charges an honest 5% flat fee on approved work.
                </p>
              </div>
            </div>
            <div className="text-center sm:text-right shrink-0">
              <span className="text-2xl font-bold text-green-700 block">95% Take-Home</span>
              <span className="text-xs text-gray-400">Paid directly to talent</span>
            </div>
          </div>
        </div>

        {/* Section: Clients */}
        <div className="mb-16">
          <div className="flex items-center gap-2 mb-6">
            <Briefcase className="h-5 w-5 text-gray-500" />
            <h2 className="text-xl font-bold text-gray-900">For Clients & Hiring Managers</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 relative">
              <span className="text-2xl font-black text-gray-200 absolute top-4 right-4">01</span>
              <h3 className="text-sm font-bold text-gray-900 mb-2">Publish Project Scopes</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                List requirements, budget range (fixed-price or hourly rate), target deadline, and needed skill tags.
              </p>
              <div className="text-xs text-blue-700 font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> 100% Free Project Posting
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 relative">
              <span className="text-2xl font-black text-gray-200 absolute top-4 right-4">02</span>
              <h3 className="text-sm font-bold text-gray-900 mb-2">Filter by Verified Score</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Review proposals with verified badge tags, standardized assessment rankings, and proven portfolios.
              </p>
              <div className="text-xs text-green-700 font-medium flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> Proctored Test Scores Included
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 relative">
              <span className="text-2xl font-black text-gray-200 absolute top-4 right-4">03</span>
              <h3 className="text-sm font-bold text-gray-900 mb-2">Approve Milestones Safely</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Release milestone payments only when deliverables meet the agreed acceptance criteria.
              </p>
              <div className="text-xs text-gray-700 font-medium flex items-center gap-1">
                <FileCheck2 className="h-3.5 w-3.5 text-blue-600" /> Milestone Escrow Protection
              </div>
            </div>
          </div>
        </div>

        {/* Section: Freelancers */}
        <div className="mb-16">
          <div className="flex items-center gap-2 mb-6">
            <Award className="h-5 w-5 text-gray-500" />
            <h2 className="text-xl font-bold text-gray-900">For Freelancers & Specialists</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 relative">
              <span className="text-2xl font-black text-gray-200 absolute top-4 right-4">01</span>
              <h3 className="text-sm font-bold text-gray-900 mb-2">Take Standardized Tests</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Complete assessments in React, Next.js, Python, Figma, or System Architecture. Score above 70% to receive verified status.
              </p>
              <div className="text-xs text-green-700 font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Instant Verifiable Certificate
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 relative">
              <span className="text-2xl font-black text-gray-200 absolute top-4 right-4">02</span>
              <h3 className="text-sm font-bold text-gray-900 mb-2">Bid With Zero Friction</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                No "connects" tax or artificial paywalls. Apply to projects with tailored cover letters and milestone proposals.
              </p>
              <div className="text-xs text-blue-700 font-medium flex items-center gap-1">
                <Coins className="h-3.5 w-3.5" /> Free Proposal Submissions
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 relative">
              <span className="text-2xl font-black text-gray-200 absolute top-4 right-4">03</span>
              <h3 className="text-sm font-bold text-gray-900 mb-2">Earn & Compound Trust</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Completed contracts generate verified client reviews and rank increases on the monthly global leaderboard.
              </p>
              <div className="text-xs text-gray-700 font-medium flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-amber-600" /> Verifiable Global Reputation
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div
          className="rounded-xl p-8 md:p-10 text-white text-center max-w-2xl mx-auto space-y-4"
          style={{ backgroundColor: "#0D1B3E" }}
        >
          <h2 className="text-xl sm:text-2xl font-bold">Ready to Experience Modern Freelance Commerce?</h2>
          <p className="text-xs sm:text-sm text-gray-300 max-w-md mx-auto leading-relaxed">
            Join thousands of businesses and verified specialists building the next generation of digital products.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/signup?role=client"
              className="py-2.5 px-5 rounded-lg text-xs font-semibold text-gray-900 bg-white hover:bg-gray-100 transition-colors w-full sm:w-auto"
            >
              Post a Project
            </Link>
            <Link
              href="/signup?role=freelancer"
              className="py-2.5 px-5 rounded-lg text-xs font-semibold text-white border border-gray-600 hover:bg-white/10 transition-colors w-full sm:w-auto"
            >
              Join as Freelancer <ArrowRight className="h-3.5 w-3.5 inline ml-1" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
