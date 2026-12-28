import Link from "next/link";
import {
  Code2,
  Laptop,
  Palette,
  TrendingUp,
  FileText,
  Video,
  Database,
  Cloud,
  Coins,
  Brush,
  ArrowRight,
  ChevronRight,
} from "lucide-react";

export const metadata = {
  title: "Categories & Disciplines | WEYVORA",
  description:
    "Explore specialized disciplines on WEYVORA. Hire certified web developers, mobile engineers, UI/UX designers, and technical writers.",
};

const CATEGORIES = [
  {
    name: "Web Development",
    slug: "web-development",
    icon: Code2,
    count: "3,400+ projects",
    description: "Modern frontend and backend architectures including Next.js, React, Node.js, TypeScript, and database optimization.",
    subcategories: ["Next.js Developers", "React Specialists", "Full Stack Engineers", "API Developers"],
  },
  {
    name: "Mobile Development",
    slug: "mobile-development",
    icon: Laptop,
    count: "1,850+ projects",
    description: "Native and cross-platform mobile apps for iOS and Android using Swift, Kotlin, React Native, and Flutter.",
    subcategories: ["React Native Apps", "Flutter Developers", "iOS Engineers", "Android Specialists"],
  },
  {
    name: "UI/UX & Product Design",
    slug: "ui-ux-design",
    icon: Palette,
    count: "2,100+ projects",
    description: "Component libraries, accessible design systems, user journeys, wireframing, and interactive prototypes in Figma.",
    subcategories: ["Figma Design Systems", "UX Research", "Mobile UI Design", "Web App Interfaces"],
  },
  {
    name: "Data Science & AI",
    slug: "data-science-ai",
    icon: Database,
    count: "1,240+ projects",
    description: "Machine learning pipelines, predictive modeling, Python data extraction, and LLM application integrations.",
    subcategories: ["Python Data Engineers", "Machine Learning", "ETL Pipelines", "Data Analytics"],
  },
  {
    name: "DevOps & Cloud Infrastructure",
    slug: "devops-cloud",
    icon: Cloud,
    count: "980+ projects",
    description: "Continuous integration, automated deployments, Docker containers, Kubernetes clusters, AWS, and GCP security.",
    subcategories: ["AWS Architects", "Kubernetes Engineers", "Docker & CI/CD", "PostgreSQL Tuning"],
  },
  {
    name: "Digital Marketing & SEO",
    slug: "digital-marketing",
    icon: TrendingUp,
    count: "1,450+ projects",
    description: "Technical SEO audits, search performance, conversion rate optimization, SEM campaigns, and analytics reporting.",
    subcategories: ["Technical SEO", "Growth Marketers", "Content Strategy", "PPC Campaigns"],
  },
  {
    name: "Technical Writing & Docs",
    slug: "content-writing",
    icon: FileText,
    count: "890+ projects",
    description: "Engineering documentation, developer portals, API reference guides, whitepapers, and technical case studies.",
    subcategories: ["API Documentation", "Developer Guides", "Technical Bloggers", "Whitepapers"],
  },
  {
    name: "Video & Motion Design",
    slug: "video-animation",
    icon: Video,
    count: "740+ projects",
    description: "Product walkthrough videos, UI animation, motion graphics, and corporate video post-production.",
    subcategories: ["Motion Graphics", "Product Demos", "Video Editing", "Explainer Videos"],
  },
  {
    name: "Graphic Design & Branding",
    slug: "graphic-design",
    icon: Brush,
    count: "1,120+ projects",
    description: "Corporate identity systems, brand guidelines, digital illustrations, presentations, and marketing collateral.",
    subcategories: ["Brand Guidelines", "Vector Illustration", "Pitch Decks", "Marketing Assets"],
  },
  {
    name: "Smart Contracts & Web3",
    slug: "blockchain",
    icon: Coins,
    count: "620+ projects",
    description: "EVM smart contract development, Solidity protocols, decentralized finance, and contract security audits.",
    subcategories: ["Solidity Developers", "Smart Contract Audits", "EVM Protocols", "Web3 Integrations"],
  },
];

export default function CategoriesPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12">
        <div className="container-weyvora">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block mb-2">
              Browse Marketplace
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              Explore All Categories
            </h1>
            <p className="text-sm text-gray-500 mt-1 leading-relaxed">
              Find projects or verified freelancers across 10 core technical and creative disciplines.
            </p>
          </div>
        </div>
      </div>

      <div className="container-weyvora py-12">
        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.slug}
                className="rounded-xl border border-gray-200 bg-white p-6 hover:border-gray-300 hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-gray-900">
                        {cat.name}
                      </h2>
                      <span className="text-xs text-gray-400">{cat.count}</span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-4">
                    {cat.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-6">
                    {cat.subcategories.map((sub) => (
                      <Link
                        key={sub}
                        href={`/freelancers?q=${encodeURIComponent(sub)}`}
                        className="text-[11px] px-2.5 py-1 rounded bg-gray-50 text-gray-600 border border-gray-150 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                      >
                        {sub}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                  <Link
                    href={`/dashboard/freelancer/projects?category=${cat.slug}`}
                    className="text-xs font-semibold text-blue-700 flex items-center gap-1 hover:underline"
                  >
                    View Projects <ChevronRight className="h-3.5 w-3.5" />
                  </Link>

                  <Link
                    href={`/freelancers?category=${cat.slug}`}
                    className="inline-flex items-center justify-center py-1.5 px-3 rounded-md text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    Find Talent
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
