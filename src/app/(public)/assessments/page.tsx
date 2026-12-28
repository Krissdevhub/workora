import Link from "next/link";
import {
  Award,
  Clock,
  CheckCircle2,
  ArrowRight,
  QrCode,
  Lock,
  Shield,
  FileCheck,
} from "lucide-react";

export const metadata = {
  title: "Skill Assessments & Certifications",
  description:
    "Prove your technical capabilities through proctored evaluations. Earn verifiable certificates recognized by global clients.",
};

const ASSESSMENTS = [
  {
    id: "nextjs-enterprise",
    title: "Next.js & React Architecture",
    category: "Web Development",
    duration: "35 mins",
    questions: "25 questions",
    passing_score: "70%",
    difficulty: "Advanced",
    topics: ["App Router", "Server Actions", "Caching & Revalidation", "SSR Security", "Web Vitals"],
  },
  {
    id: "typescript-core",
    title: "TypeScript Systems & Advanced Typings",
    category: "Web Development",
    duration: "30 mins",
    questions: "25 questions",
    passing_score: "70%",
    difficulty: "Advanced",
    topics: ["Generics", "Conditional Types", "Discriminated Unions", "Mapped Types", "Compiler Options"],
  },
  {
    id: "uiux-design-systems",
    title: "Enterprise UI/UX & Design Systems",
    category: "Design",
    duration: "40 mins",
    questions: "30 questions",
    passing_score: "75%",
    difficulty: "Intermediate",
    topics: ["Design Tokens", "WCAG 2.1 AA", "Figma Components", "Micro-Interactions", "Heuristic Evaluation"],
  },
  {
    id: "python-data-backend",
    title: "Python Data Pipelines & Backend APIs",
    category: "Data & Backend",
    duration: "35 mins",
    questions: "25 questions",
    passing_score: "70%",
    difficulty: "Intermediate",
    topics: ["Pandas", "FastAPI / Async", "SQLAlchemy", "ETL Architecture", "Memory Profiling"],
  },
  {
    id: "postgres-database-optimization",
    title: "PostgreSQL Schema Design & Tuning",
    category: "Database & Cloud",
    duration: "35 mins",
    questions: "25 questions",
    passing_score: "75%",
    difficulty: "Advanced",
    topics: ["EXPLAIN ANALYZE", "B-Tree vs GIN Indexing", "Partitioning", "Concurrency", "PgBouncer"],
  },
  {
    id: "technical-seo-growth",
    title: "Technical SEO & Search Performance",
    category: "Growth & Marketing",
    duration: "30 mins",
    questions: "20 questions",
    passing_score: "70%",
    difficulty: "Intermediate",
    topics: ["Core Web Vitals", "Structured Data / JSON-LD", "Crawl Budget", "Canonical Architecture", "Log Analysis"],
  },
];

export default function AssessmentsDirectoryPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-weyvora">
          <div className="max-w-3xl mx-auto text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-xs font-semibold text-blue-700">
              <Award className="h-3.5 w-3.5 text-blue-600" />
              Verifiable Talent Standard
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
              Prove Your Skills. Stand Out.
            </h1>
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed max-w-xl mx-auto">
              Prove your practical skills. Take timed assessments, earn shareable score certificates, and apply to client projects.
            </p>
          </div>
        </div>
      </div>

      <div className="container-weyvora py-12">
        {/* Anti-Cheating & Integrity Banner */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 md:p-8 mb-12 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-4.5 w-4.5 text-blue-700" />
            <h3 className="text-sm font-bold text-gray-900">
              Proctored & Anti-Cheating Standards
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-gray-900 block mb-0.5">Dynamic Question Pools</strong>
                Questions and options are sampled from an audited pool of practical industry scenarios.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-gray-900 block mb-0.5">Time & Tab Controls</strong>
                Strict countdown timers and blur detection prevent unfair external assistance.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-gray-900 block mb-0.5">Unique Certificate ID</strong>
                Every certificate contains a unique lookup identifier hosted on a public verification URL.
              </div>
            </div>
          </div>
        </div>

        {/* Assessment Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {ASSESSMENTS.map((test) => (
            <div
              key={test.id}
              className="rounded-xl border border-gray-200 bg-white p-6 hover:border-gray-300 hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="badge badge-blue text-[11px]">{test.category}</span>
                  <span className="badge badge-gray text-[11px]">{test.difficulty}</span>
                </div>

                <h2 className="text-base font-bold text-gray-900 mb-2 leading-snug">
                  {test.title}
                </h2>

                <div className="flex items-center gap-3 text-xs text-gray-500 mb-4 pb-3 border-b border-gray-100">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-gray-400" /> {test.duration}
                  </span>
                  <span>•</span>
                  <span>{test.questions}</span>
                  <span>•</span>
                  <span>Pass: {test.passing_score}</span>
                </div>

                <div className="space-y-1.5 mb-6">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">
                    Core Topics:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {test.topics.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-gray-50 text-gray-600 border border-gray-150"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100">
                <Link
                  href={`/dashboard/freelancer/assessments`}
                  className="w-full inline-flex items-center justify-center py-2 px-4 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer text-center"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  Start Assessment <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Public Certificate Verification */}
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-8 text-center max-w-xl mx-auto space-y-3">
          <div className="h-10 w-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mx-auto">
            <QrCode className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">
            Public Certificate Verification
          </h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Every passed test generates a public verification page with your actual score and unique certificate ID for LinkedIn and resumes.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard/freelancer/assessments"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-gray-800 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Take a Skill Assessment <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
