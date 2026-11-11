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

  // Fetch platform stats
  const { count: freelancerCount } = await supabase
    .from("freelancer_profiles")
    .select("*", { count: "exact", head: true });

  const { count: projectCount } = await supabase
    .from("projects")
    .select("*", { count: "exact", head: true })
    .eq("status", "published");

  const cats = (categories as Category[]) ?? [];
  const fCount = freelancerCount ?? 1480;
  const pCount = projectCount ?? 280;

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

        <div className="container-workora relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left: Value Proposition & Developer Search */}
            <div className="lg:col-span-7 space-y-6">
              {/* Engineering Terminal Badge — Zero Sparkles */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-gray-100/80 border border-gray-200 text-xs font-mono text-gray-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-gray-800">SYSTEM V2.4</span>
                <span className="text-gray-400">•</span>
                <span>PROCTORED ASSESSMENTS &amp; 5% FLAT COMMISSION</span>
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
                A merit-based talent exchange for builders. Pre-evaluated technical assessments, tamper-proof cryptographic credentials, and an honest 5% platform fee.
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
                  <span>5% Flat Fee (Never 20%)</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span>Proctored Coding Tests</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-gray-700" />
                  <span>Zero Bidding Charges</span>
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
          STATS BAR
      ═══════════════════════════════════════════ */}
      <section className="border-b border-gray-200 bg-gray-50/70 py-8">
        <div className="container-workora">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 divide-x-0 md:divide-x divide-gray-200">
            <div className="stat-item pl-0 md:pl-8 first:pl-0">
              <div className="stat-value">{fCount.toLocaleString()}+</div>
              <div className="stat-label">Verified professionals</div>
            </div>
            <div className="stat-item pl-0 md:pl-8">
              <div className="stat-value">{pCount.toLocaleString()}+</div>
              <div className="stat-label">Active projects</div>
            </div>
            <div className="stat-item pl-0 md:pl-8">
              <div className="stat-value">5%</div>
              <div className="stat-label">Platform commission</div>
            </div>
            <div className="stat-item pl-0 md:pl-8">
              <div className="stat-value">30+</div>
              <div className="stat-label">Skill categories</div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          CATEGORIES DISCOVERY
      ═══════════════════════════════════════════ */}
      <section className="section bg-white">
        <div className="container-workora">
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
          WHY WORKORA — VALUE PROPOSITION & TRUST
      ═══════════════════════════════════════════ */}
      <section className="section bg-gray-50/70 border-t border-gray-200">
        <div className="container-workora">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <p className="text-label mb-2">Engineered For Quality</p>
            <h2 className="heading-2">Everything you need to hire, build, and scale with certainty</h2>
            <p className="text-sm sm:text-base text-gray-600 mt-2">
              Workora combines proctored technical vetting, milestone escrow protection, and a transparent 5% platform fee to guarantee high-performance collaboration.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {/* Feature 1 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center mb-4 text-[#1B3A6B]">
                <Shield className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Milestone Escrow Protection
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Project funds are deposited upfront into secure escrow. Clients inspect code deliverables before approving payment; freelancers are guaranteed payment for approved work.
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
                No self-reported buzzwords or inflated resumes. Candidates complete timed, standardized coding assessments with tamper-proof cryptographic credential badges.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all">
              <div className="h-10 w-10 rounded-lg bg-purple-50 flex items-center justify-center mb-4 text-purple-700">
                <Scale className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Fair 5% Flat Platform Fee
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Legacy platforms deduct 10%–20% and charge for &apos;connects&apos; tokens. Workora charges a flat 5% on completed milestones—meaning engineers keep 95% of their gross earnings.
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
                Verified Proof of Work
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Review verified past deliverables, client feedback scores, on-time delivery rates, and proctored technical percentiles before initiating a contract.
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
                  Post your technical scope in 2 minutes. Receive proposals from pre-screened engineers with verified assessment percentiles and clear milestone milestones.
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
                  Prove your skills through standardized assessments, earn tamper-proof credentials, and submit unlimited free proposals to verified global clients.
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
          HOW WORKORA WORKS (DUAL WORKFLOW)
      ═══════════════════════════════════════════ */}
      <section className="section bg-white border-t border-gray-200">
        <div className="container-workora">
          <div className="text-center mb-12">
            <p className="text-label mb-2">Merit-Based Process</p>
            <h2 className="heading-2">How Workora operates</h2>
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
                  { step: "01", title: "Post technical scope", desc: "List deliverables, required framework proficiency, and milestone budget — completely free." },
                  { step: "02", title: "Review verified scores", desc: "Filter candidates by confirmed proctored test percentiles, not self-reported claims." },
                  { step: "03", title: "Approve milestone release", desc: "Funds held in escrow are released only when code deliverables pass acceptance checks." },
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
                  { step: "01", title: "Pass proctored evaluation", desc: "Take timed assessments in React, Next.js, Python, or SQL and earn tamper-proof certificates." },
                  { step: "02", title: "Bid without artificial fees", desc: "Zero 'connects' tokens or bidding charges. Apply freely to projects matching your rank." },
                  { step: "03", title: "Keep 95% of your contract", desc: "Workora takes only 5% on approved milestones. 95% goes directly to your earnings ledger." },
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
          THE WORKORA DIFFERENCE (5% vs 20%)
      ═══════════════════════════════════════════ */}
      <section className="section bg-gray-50/70 border-t border-gray-200">
        <div className="container-workora">
          <div className="text-center mb-10">
            <p className="text-label mb-2">Marketplace Comparison</p>
            <h2 className="heading-2">Built for fairness &amp; developer trust</h2>
          </div>

          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs">
              <div className="grid grid-cols-3 text-center border-b border-gray-200">
                <div className="p-3.5 bg-gray-50 border-r border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Capability
                </div>
                <div className="p-3.5 bg-blue-50/70 border-r border-gray-200 text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Workora
                </div>
                <div className="p-3.5 bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Legacy Platforms
                </div>
              </div>
              {[
                ["Platform commission", "5% Flat", "10% – 20% Cuts"],
                ["Proposal fees (Connects)", "100% Free", "Paid Tokens Required"],
                ["Skill verification", "Proctored & Audited", "Self-Reported Badges"],
                ["Certificate authenticity", "Cryptographic URL & QR", "None / Screenshots"],
                ["Project posting", "Free", "Free / Up-charges"],
                ["Multi-currency escrow", "9 Currencies supported", "High FX Conversion Rates"],
              ].map(([feature, workora, others], i) => (
                <div
                  key={feature}
                  className={`grid grid-cols-3 text-center border-b last:border-b-0 border-gray-100 ${i % 2 === 0 ? "bg-white" : "bg-gray-50/30"}`}
                >
                  <div className="p-3.5 border-r border-gray-100 text-xs sm:text-sm text-gray-700 text-left px-5 font-medium">
                    {feature}
                  </div>
                  <div className="p-3.5 border-r border-gray-100 text-xs sm:text-sm font-semibold text-green-700 flex items-center justify-center gap-1 bg-green-50/40">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                    {workora}
                  </div>
                  <div className="p-3.5 text-xs sm:text-sm text-gray-400">
                    {others}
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
        <div className="container-workora text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
            Ready to hire or prove your engineering skills?
          </h2>
          <p className="text-gray-300 mb-8 max-w-md mx-auto text-xs sm:text-sm leading-relaxed">
            Join thousands of developers and companies on the verified talent network with fair 5% platform fees.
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
