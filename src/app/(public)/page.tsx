import Link from "next/link";
import {
  ArrowRight,
  Search,
  Shield,
  Award,
  CheckCircle2,
  Users,
  Briefcase,
  Code2,
  Palette,
  LineChart,
  PenLine,
  Megaphone,
  Database,
  Smartphone,
  ChevronRight,
  Terminal,
  Lock,
  Scale,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { HeroDeveloperWidget } from "@/components/home/HeroDeveloperWidget";

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────
interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  project_count?: number;
}

// ──────────────────────────────────────────────
// Icon map for categories
// ──────────────────────────────────────────────
const CATEGORY_ICONS: Record<string, React.ElementType> = {
  "web-development": Code2,
  "mobile-development": Smartphone,
  "design-creative": Palette,
  "data-science-analytics": LineChart,
  "writing-content": PenLine,
  "digital-marketing": Megaphone,
  "database-administration": Database,
  default: Briefcase,
};

function getCategoryIcon(slug: string) {
  return CATEGORY_ICONS[slug] || CATEGORY_ICONS.default;
}

export default async function HomePage() {
  const supabase = await createClient();

  // Fetch categories
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, slug, description")
    .eq("is_active", true)
    .order("name")
    .limit(8);

  const cats = (categories as Category[]) ?? [];

  const quickStackTags = [
    { label: "Next.js 15", query: "Next.js" },
    { label: "TypeScript", query: "TypeScript" },
    { label: "PostgreSQL", query: "PostgreSQL" },
    { label: "Python", query: "Python" },
    { label: "Figma", query: "Figma" },
  ];

  return (
    <div className="bg-white">
      {/* ═══════════════════════════════════════════
          HERO SECTION — HIGH-END DEVELOPER MARKETPLACE
      ═══════════════════════════════════════════ */}
      <section className="relative border-b border-gray-200 bg-white bg-grid-pattern pt-12 pb-16 lg:py-20 overflow-hidden">
        {/* Subtle radial center accent */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(37,99,235,0.06),transparent_100%)] pointer-events-none" />

        <div className="container-weyvora relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left: Value Proposition & Developer Search */}
            <div className="lg:col-span-7 space-y-6">
              {/* Engineering Terminal Badge — Zero Sparkles */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-gray-100/80 border border-gray-200 text-xs font-mono text-gray-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-gray-800">EARLY ACCESS</span>
                <span className="text-gray-400">•</span>
                <span>PROCTORED SKILL TESTS &amp; DIRECT COLLABORATION</span>
              </div>

              {/* High-Precision Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-gray-900 leading-[1.12]">
                Where top engineers prove skill.{" "}
                <span className="block text-[#1B3A6B]">
                  And companies hire with certainty.
                </span>
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-xl">
                A merit-based talent exchange for builders. Standardized technical assessments, lookupable score certificates, and free early-access collaboration. Escrow and payment protection are Coming soon.
              </p>

              {/* Developer Search Bar */}
              <div className="space-y-2.5 max-w-lg">
                <form action="/freelancers" method="GET" className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      name="q"
                      placeholder="Search verified engineers by skill or framework..."
                      className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all shadow-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white rounded-lg transition-colors shrink-0 shadow-xs cursor-pointer"
                    style={{ backgroundColor: "#1B3A6B" }}
                  >
                    Search Talent
                  </button>
                </form>

                {/* Quick Stack Shortcuts */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500 pt-1">
                  <span className="text-[11px] font-mono text-gray-400">Popular:</span>
                  {quickStackTags.map((tag) => (
                    <Link
                      key={tag.label}
                      href={`/freelancers?q=${encodeURIComponent(tag.query)}`}
                      className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-blue-700 transition-colors border border-gray-200"
                    >
                      {tag.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Dual Action CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/signup?role=client"
                  className="px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-white transition-all shadow-xs hover:shadow-sm inline-flex items-center gap-1.5"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  Post a Project Free
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/assessments"
                  className="px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
                >
                  <Terminal className="h-4 w-4 text-gray-500" />
                  Take Skill Assessment
                </Link>
              </div>

              {/* Trust Micro-Metrics */}
              <div className="pt-4 border-t border-gray-200/80 flex flex-wrap items-center gap-6 text-xs text-gray-500">
                <div className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Early Access: Free to Use</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span>Proctored Coding Tests</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-amber-600" />
                  <span>Escrow &amp; Wallet (Coming soon)</span>
                </div>
              </div>
            </div>

            {/* Right: Live Interactive Developer Widget */}
            <div className="lg:col-span-5 lg:pl-4">
              <HeroDeveloperWidget />
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          CATEGORIES DISCOVERY
      ═══════════════════════════════════════════ */}
      <section className="section bg-white">
        <div className="container-weyvora">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-label mb-2">Explore by category</p>
              <h2 className="heading-2">Find talent across modern disciplines</h2>
            </div>
            <Link
              href="/categories"
              className="hidden sm:flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline"
            >
              All categories <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {cats.length > 0
              ? cats.map((cat) => {
                  const Icon = getCategoryIcon(cat.slug);
                  return (
                    <Link
                      key={cat.id}
                      href={`/freelancers?domain=${cat.slug}`}
                      className="group flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-xs transition-all duration-150"
                    >
                      <div className="h-9 w-9 rounded-lg bg-gray-100 group-hover:bg-blue-50 flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="h-4.5 w-4.5 text-gray-600 group-hover:text-blue-700 transition-colors" />
                      </div>
                      <span className="text-sm font-medium text-gray-800 group-hover:text-gray-900 leading-tight">
                        {cat.name}
                      </span>
                    </Link>
                  );
                })
              : [
                  "Web Development",
                  "Mobile Apps",
                  "UI/UX Design",
                  "Data Science & AI",
                  "DevOps & Cloud",
                  "Writing & Docs",
                  "Smart Contracts",
                  "Product Engineering",
                ].map((name, i) => {
                  const icons = [Code2, Smartphone, Palette, LineChart, Database, PenLine, Database, Briefcase];
                  const Icon = icons[i];
                  return (
                    <Link
                      key={name}
                      href="/freelancers"
                      className="group flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-xs transition-all duration-150"
                    >
                      <div className="h-9 w-9 rounded-lg bg-gray-100 group-hover:bg-blue-50 flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="h-4.5 w-4.5 text-gray-600 group-hover:text-blue-700 transition-colors" />
                      </div>
                      <span className="text-sm font-medium text-gray-800 group-hover:text-gray-900 leading-tight">
                        {name}
                      </span>
                    </Link>
                  );
                })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          WHY WEYVORA — VALUE PROPOSITION & TRUST
      ═══════════════════════════════════════════ */}
      <section className="section bg-gray-50/70 border-t border-gray-200">
        <div className="container-weyvora">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <p className="text-label mb-2">Engineered For Quality</p>
            <h2 className="heading-2">Everything you need to hire, build, and scale with certainty</h2>
            <p className="text-sm sm:text-base text-gray-600 mt-2">
              WEYVORA combines proctored skill assessments, clear milestone workflows, and transparent early-access terms.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {/* Feature 1 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center mb-4 text-amber-700">
                <Shield className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-base font-bold text-gray-900">
                  Escrow &amp; Payment Protection
                </h3>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                  Coming soon
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Automated milestone escrow, wallet settlement, and multi-currency payouts are Coming soon and unavailable during early access.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-emerald-50 flex items-center justify-center mb-4 text-emerald-700">
                <Terminal className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Proctored Skill Assessments
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Candidates complete timed, standardized coding assessments showing their actual score and Skill test passed status.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-purple-50 flex items-center justify-center mb-4 text-purple-700">
                <Scale className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Transparent Early Access Fees
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Registration, project posting, and proposals are free during early access. Any future platform fees will be announced before they apply.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center mb-4 text-amber-700">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Enterprise IP Protection &amp; NDA
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Standardized direct contracts assign full intellectual property ownership to the client upon milestone payment, backed by complete data confidentiality.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-cyan-50 flex items-center justify-center mb-4 text-cyan-700">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Objective Skill Scores
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Review actual technical assessment scores and public certificate records before initiating a contract.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center mb-4 text-indigo-700">
                <Briefcase className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Role-Isolated Workspaces
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Dedicated client project management dashboards and freelancer opportunity workspaces prevent cross-role data leaks and streamline contract execution.
              </p>
            </div>
          </div>

          {/* Dual Perspective Action Banners */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-8 rounded-2xl bg-white border border-gray-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="badge badge-blue text-[11px] mb-3">For Businesses &amp; Founders</span>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Need senior technical talent for your next release?
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-6">
                  Post your technical scope in minutes. Review applicants with real skill assessment scores and clear milestone deliverables.
                </p>
              </div>
              <div>
                <Link
                  href="/signup?role=client"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-white transition-all shadow-xs"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  Post a Project Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="p-8 rounded-2xl bg-white border border-gray-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="badge badge-green text-[11px] mb-3">For Developers &amp; Specialists</span>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Looking for premium contracts and zero bidding fees?
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-6">
                  Prove your skills through standardized assessments, earn shareable score certificates, and submit proposals free during early access.
                </p>
              </div>
              <div>
                <Link
                  href="/signup?role=freelancer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-gray-800 bg-gray-100 hover:bg-gray-200 transition-all border border-gray-200"
                >
                  Apply as Freelancer
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          HOW WEYVORA WORKS (DUAL WORKFLOW)
      ═══════════════════════════════════════════ */}
      <section className="section bg-white border-t border-gray-200">
        <div className="container-weyvora">
          <div className="text-center mb-12">
            <p className="text-label mb-2">Merit-Based Process</p>
            <h2 className="heading-2">How WEYVORA operates</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-12 max-w-4xl mx-auto">
            {/* For clients */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                <Briefcase className="h-4.5 w-4.5 text-blue-700" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800">
                  For Clients &amp; Hiring Managers
                </h3>
              </div>
              <ol className="space-y-5">
                {[
                  { step: "01", title: "Post technical scope", desc: "List deliverables, required framework proficiency, and budget range — completely free." },
                  { step: "02", title: "Review assessment scores", desc: "Evaluate candidates by their actual proctored test scores and Skill test passed status." },
                  { step: "03", title: "Approve milestones cleanly", desc: "Track deliverable approvals in your workspace. Automated escrow is Coming soon." },
                ].map(({ step, title, desc }) => (
                  <li key={step} className="flex gap-4">
                    <span className="h-7 w-7 rounded-md bg-gray-100 text-xs font-mono font-bold text-gray-600 flex items-center justify-center shrink-0 mt-0.5">
                      {step}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 mb-0.5">{title}</h4>
                      <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* For freelancers */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                <Users className="h-4.5 w-4.5 text-green-700" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800">
                  For Developers &amp; Freelancers
                </h3>
              </div>
              <ol className="space-y-5">
                {[
                  { step: "01", title: "Pass timed assessment", desc: "Take assessments in React, Next.js, Python, or SQL and earn public score certificates." },
                  { step: "02", title: "Submit free proposals", desc: "Apply freely during early access to open client projects without posting or proposal fees." },
                  { step: "03", title: "Keep full early-access terms", desc: "Escrow, multi-currency wallet, and payment protection are Coming soon; early-access contracts settle outside WEYVORA." },
                ].map(({ step, title, desc }) => (
                  <li key={step} className="flex gap-4">
                    <span
                      className="h-7 w-7 rounded-md text-xs font-mono font-bold text-white flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: "#1B3A6B" }}
                    >
                      {step}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 mb-0.5">{title}</h4>
                      <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          PLATFORM CAPABILITY SUMMARY
      ═══════════════════════════════════════════ */}
      <section className="section bg-gray-50/70 border-t border-gray-200">
        <div className="container-weyvora">
          <div className="text-center mb-10">
            <p className="text-label mb-2">Early Access Availability</p>
            <h2 className="heading-2">Built for clarity &amp; transparent expectations</h2>
          </div>

          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs">
              <div className="grid grid-cols-2 text-center border-b border-gray-200">
                <div className="p-3.5 bg-gray-50 border-r border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Capability
                </div>
                <div className="p-3.5 bg-blue-50/70 text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Early Access Status
                </div>
              </div>
              {[
                ["Project posting & proposals", "Active (Free during early access)"],
                ["Timed skill assessments", "Active (Actual score & Skill test passed)"],
                ["Public certificate lookup URL & QR", "Active"],
                ["Milestone deliverable tracking", "Active (Status-only approval)"],
                ["Escrow & payment protection", "Coming soon"],
                ["Multi-currency wallet & payouts", "Coming soon"],
              ].map(([feature, status], i) => (
                <div
                  key={feature}
                  className={`grid grid-cols-2 text-center border-b last:border-b-0 border-gray-100 ${i % 2 === 0 ? "bg-white" : "bg-gray-50/30"}`}
                >
                  <div className="p-3.5 border-r border-gray-100 text-xs sm:text-sm text-gray-700 text-left px-5 font-medium">
                    {feature}
                  </div>
                  <div className="p-3.5 text-xs sm:text-sm font-semibold text-gray-800 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className={`h-3.5 w-3.5 ${status === "Coming soon" ? "text-amber-600" : "text-green-600"}`} />
                    <span className={status === "Coming soon" ? "text-amber-700" : "text-green-700"}>{status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          FINAL CTA
      ═══════════════════════════════════════════ */}
      <section className="py-16 border-t border-gray-200" style={{ backgroundColor: "#0D1B3E" }}>
        <div className="container-weyvora text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
            Ready to hire or prove your engineering skills?
          </h2>
          <p className="text-gray-300 mb-8 max-w-md mx-auto text-xs sm:text-sm leading-relaxed">
            Join WEYVORA during early access to connect with specialists and showcase timed skill assessment scores.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/signup?role=client"
              className="px-6 py-2.5 rounded-lg font-semibold text-[#0D1B3E] bg-white hover:bg-gray-100 transition-colors text-xs sm:text-sm shadow-xs"
            >
              Post a Project
            </Link>
            <Link
              href="/signup?role=freelancer"
              className="px-6 py-2.5 rounded-lg font-semibold text-white border border-gray-600 hover:bg-white/10 transition-colors text-xs sm:text-sm"
            >
              Join as Verified Talent
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
