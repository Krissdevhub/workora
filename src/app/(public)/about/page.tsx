import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, Award, Globe, ArrowRight, ExternalLink } from "lucide-react";

export const metadata = {
  title: "About",
  description:
    "Learn about WEYVORA, operated by Krishna Pandey, sole proprietor, KrissDevHub Technologies.",
};

export default function AboutPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-weyvora">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block">
              Our Mission &amp; Company
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
              Work. Prove. Grow.
            </h1>
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
              WEYVORA is operated by{" "}
              <strong className="text-gray-800">Krishna Pandey, sole proprietor, KrissDevHub Technologies</strong>{" "}
              (<a
                href="https://www.krissdevhub.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-700 hover:underline"
              >
                krissdevhub.dev
              </a>), focusing on standardized skill assessments and transparent hiring workflows.
            </p>
          </div>
        </div>
      </div>

      <div className="container-weyvora py-12 max-w-4xl">
        {/* Narrative Section */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 md:p-10 mb-12 space-y-6 text-sm text-gray-600 leading-relaxed">
          <h2 className="text-xl font-bold text-gray-900">
            Why WEYVORA Exists
          </h2>
          <p>
            The global freelance economy is fractured by two systemic issues:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
            <div className="p-4 rounded-lg bg-blue-50/70 border border-blue-200">
              <h3 className="font-bold text-blue-900 mb-1 text-xs sm:text-sm">1. Skill-First Hiring</h3>
              <p className="text-xs text-blue-800 leading-relaxed">
                Timed technical evaluations let engineers and designers present real assessment scores alongside project proposals.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-blue-50/70 border border-blue-200">
              <h3 className="font-bold text-blue-900 mb-1 text-xs sm:text-sm">2. Early Access Transparency</h3>
              <p className="text-xs text-blue-800 leading-relaxed">
                Project posting and proposals are free during early access. Escrow, multi-currency wallet, and payment protection are Coming soon, and future fees will be announced before they apply.
              </p>
            </div>
          </div>

          <h3 className="text-base font-bold text-gray-900 pt-2">The WEYVORA Standard</h3>
          <p>
            We built WEYVORA around timed technical assessments, lookupable score certificates, and direct milestone status tracking.
          </p>
          <p>
            Whether you are an engineering director in London looking for an expert Next.js architect or an ambitious designer in Tokyo proving your Figma design system mastery, WEYVORA provides the verifiable credibility layer.
          </p>
        </div>

        {/* Core Principles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
              <Award className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1">Merit Above Noise</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              We reward demonstrated competence. Freelancers who pass timed assessments showcase their actual test score directly on their profile.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="h-10 w-10 rounded-lg bg-green-50 text-green-700 flex items-center justify-center mb-4">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1">Total Transparency</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              No hidden fees, no fake client reviews, no fabricated metrics. Every certificate and completed contract has an authentic ledger record.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
              <Globe className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1">Global Equal Opportunity</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Technical excellence has no borders. A verified 96% score carries equal weight whether you reside in San Francisco, Bengaluru, Berlin, or Nairobi.
            </p>
          </div>
        </div>

        {/* Founder & Leadership Card — KrissDevHub */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 mb-16 shadow-xs">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
            {/* Founder Photo */}
            <div className="relative w-32 h-44 sm:w-36 sm:h-48 rounded-xl overflow-hidden shadow-sm shrink-0 border border-gray-200">
              <Image
                src="/images/founder-krishna-pandey.jpg"
                alt="Krishna Pandey — Founder & CEO"
                fill
                className="object-cover object-top"
                sizes="(max-width: 768px) 128px, 144px"
                priority
              />
            </div>

            {/* Founder & Company Details */}
            <div className="space-y-3 text-center md:text-left flex-1">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-[11px] font-semibold text-blue-700">
                <span>KrissDevHub Technologies Flagship Initiative</span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Krishna Pandey
                </h3>
                <p className="text-xs font-semibold text-blue-800">
                  Founder &amp; CEO,{" "}
                  <a
                    href="https://www.krissdevhub.dev/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    KrissDevHub Technologies
                  </a>
                </p>
              </div>

              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                WEYVORA is operated by{" "}
                <strong className="text-gray-900">Krishna Pandey, sole proprietor, KrissDevHub Technologies</strong> (<a href="https://www.krissdevhub.dev/" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline font-medium">krissdevhub.dev</a>) so skilled developers and specialists can demonstrate capability through real assessment scores while keeping early-access collaboration straightforward and transparent.
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs">
                <a
                  href="https://www.krissdevhub.dev/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-white transition-colors"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  Visit KrissDevHub Technologies <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Action Call */}
        <div className="text-center">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center py-2.5 px-6 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer shadow-xs hover:shadow-sm"
            style={{ backgroundColor: "#1B3A6B" }}
          >
            Join the WEYVORA Network <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
