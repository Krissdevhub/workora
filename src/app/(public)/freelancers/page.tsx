"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  ShieldCheck,
  Star,
  MapPin,
  Award,
  ExternalLink,
  Filter,
  X,
  SlidersHorizontal,
  CheckCircle2,
} from "lucide-react";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { VerifiedCredentialBadge } from "@/components/certificates/VerifiedCredentialBadge";

interface Freelancer {
  id: string;
  name: string;
  headline: string;
  domain: "web" | "mobile" | "design" | "cloud" | "data";
  bio: string;
  country: string;
  hourly_rate: string;
  currency: string;
  rating: number;
  reviews_count: number;
  projects_completed: number;
  skills: string[];
  top_assessment: {
    skill: string;
    score: number;
    rank: string;
    cert_id: string;
  };
}

const VERIFIED_FREELANCERS: Freelancer[] = [
  {
    id: "ebf37446-3ad0-4cbd-b634-69c61ac2b436",
    name: "Marcus Vance",
    headline: "Staff React & Next.js Performance Architect",
    domain: "web",
    bio: "Over 8 years scaling web applications. Specializing in Next.js App Router migrations, complex state management, sub-second web vitals, and Supabase database architecture.",
    country: "Berlin, Germany",
    hourly_rate: "$85",
    currency: "USD",
    rating: 4.98,
    reviews_count: 32,
    projects_completed: 24,
    skills: ["Next.js", "TypeScript", "React", "PostgreSQL", "Tailwind CSS"],
    top_assessment: {
      skill: "Next.js Architecture",
      score: 96,
      rank: "Top 2% Globally",
      cert_id: "CERT-V491A",
    },
  },
  {
    id: "71fe2d28-970f-4715-b3df-694e416a9524",
    name: "Aiko Tanaka",
    headline: "Principal Product Designer & Accessible Design Systems",
    domain: "design",
    bio: "Passionate about enterprise UI/UX with WCAG 2.1 AA compliance. Built scalable component systems in Figma adopted by 40+ engineering teams across Tokyo and London.",
    country: "Tokyo, Japan",
    hourly_rate: "$75",
    currency: "USD",
    rating: 5.0,
    reviews_count: 41,
    projects_completed: 31,
    skills: ["Figma", "UI/UX Design", "Design Systems", "Prototyping", "WCAG"],
    top_assessment: {
      skill: "UI/UX & Design Systems",
      score: 98,
      rank: "Top 1% Globally",
      cert_id: "CERT-T882X",
    },
  },
  {
    id: "ae7124e7-41e1-4f42-a848-341de7bae2ce",
    name: "Devon Reed",
    headline: "Cloud Reliability & Kubernetes Platform Specialist",
    domain: "cloud",
    bio: "AWS and GCP certified infrastructure engineer. Designing zero-downtime CI/CD deployment pipelines, Terraform infrastructure as code, and automated security hardening.",
    country: "Austin, United States",
    hourly_rate: "$95",
    currency: "USD",
    rating: 4.95,
    reviews_count: 27,
    projects_completed: 19,
    skills: ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD"],
    top_assessment: {
      skill: "Cloud & DevOps Architecture",
      score: 94,
      rank: "Top 5% Globally",
      cert_id: "CERT-R339K",
    },
  },
  {
    id: "cd71c9e7-ce85-477e-9736-7c8e7e435769",
    name: "Elena Rostova",
    headline: "Python Data Engineer & Pipeline Architect",
    domain: "data",
    bio: "Expert in building low-latency data pipelines, Apache Spark transformations, and automated business intelligence workflows for fintech and e-commerce leaders.",
    country: "Prague, Czech Republic",
    hourly_rate: "$65",
    currency: "USD",
    rating: 4.92,
    reviews_count: 18,
    projects_completed: 15,
    skills: ["Python", "Pandas", "ETL", "PostgreSQL", "FastAPI"],
    top_assessment: {
      skill: "Python & Data Structures",
      score: 92,
      rank: "Top 8% Globally",
      cert_id: "CERT-P104L",
    },
  },
  {
    id: "e59fc731-9531-4b7d-954c-01c6364cf1c0",
    name: "Kenji Sato",
    headline: "Lead Mobile Engineer (React Native & Flutter)",
    domain: "mobile",
    bio: "Specializing in high-performance cross-platform iOS and Android mobile architectures with native bridges, offline-first SQLite sync, and sub-60fps fluid UI animations.",
    country: "Singapore",
    hourly_rate: "$80",
    currency: "USD",
    rating: 4.96,
    reviews_count: 23,
    projects_completed: 21,
    skills: ["React Native", "Flutter", "iOS", "Android", "TypeScript", "Mobile UI"],
    top_assessment: {
      skill: "React Native Performance",
      score: 97,
      rank: "Top 2% Globally",
      cert_id: "CERT-M712K",
    },
  },
];

const DOMAINS = [
  { id: "all", label: "All Domains" },
  { id: "web", label: "Web Development" },
  { id: "mobile", label: "Mobile Apps" },
  { id: "design", label: "UI/UX Design" },
  { id: "cloud", label: "DevOps & Cloud" },
  { id: "data", label: "Data Science & AI" },
];

function FreelancersContent() {
  const { formatCurrency, currency } = useCurrency();
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialQuery = searchParams?.get("q") || "";
  const initialDomain = searchParams?.get("domain") || "all";

  const [searchQuery, setSearchQuery] = React.useState(initialQuery);
  const [selectedDomain, setSelectedDomain] = React.useState(initialDomain);

  // Sync state with URL params if they change
  React.useEffect(() => {
    if (searchParams) {
      setSearchQuery(searchParams.get("q") || "");
      setSelectedDomain(searchParams.get("domain") || "all");
    }
  }, [searchParams]);

  // Update URL parameters
  const updateFilters = (newQuery: string, newDomain: string) => {
    const params = new URLSearchParams();
    if (newQuery.trim()) params.set("q", newQuery.trim());
    if (newDomain && newDomain !== "all") params.set("domain", newDomain);
    
    const queryString = params.toString();
    const newPath = queryString ? `/freelancers?${queryString}` : "/freelancers";
    router.replace(newPath, { scroll: false });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    updateFilters(val, selectedDomain);
  };

  const handleDomainSelect = (domainId: string) => {
    setSelectedDomain(domainId);
    updateFilters(searchQuery, domainId);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDomain("all");
    router.replace("/freelancers", { scroll: false });
  };

  // Filter logic
  const filteredFreelancers = React.useMemo(() => {
    return VERIFIED_FREELANCERS.filter((fl) => {
      // Domain filter
      if (selectedDomain !== "all" && fl.domain !== selectedDomain) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = fl.name.toLowerCase().includes(q);
        const matchesHeadline = fl.headline.toLowerCase().includes(q);
        const matchesBio = fl.bio.toLowerCase().includes(q);
        const matchesCountry = fl.country.toLowerCase().includes(q);
        const matchesSkills = fl.skills.some((s) => s.toLowerCase().includes(q));
        const matchesAssessment = fl.top_assessment.skill.toLowerCase().includes(q);

        if (
          !matchesName &&
          !matchesHeadline &&
          !matchesBio &&
          !matchesCountry &&
          !matchesSkills &&
          !matchesAssessment
        ) {
          return false;
        }
      }

      return true;
    });
  }, [searchQuery, selectedDomain]);

  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-10">
        <div className="container-weyvora">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-xs font-semibold text-blue-700 mb-3">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              Verified Professionals
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Discover Top Global Talent
            </h1>
            <p className="text-sm text-gray-500 mt-1 leading-relaxed">
              Every freelancer here has proven their technical ability through proctored evaluations and cryptographic assessments.
            </p>
          </div>
        </div>
      </div>

      <div className="container-weyvora py-8">
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-xs space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilters(searchQuery, selectedDomain);
            }}
            className="flex flex-col md:flex-row gap-3"
          >
            {/* Search Input */}
            <div className="flex-1 relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search talent by title, name, or skill (e.g. Next.js, Figma, Python, Flutter)..."
                className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    updateFilters("", selectedDomain);
                  }}
                  className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Domain Dropdown */}
            <div className="w-full md:w-56 shrink-0">
              <select
                aria-label="Filter by Domain"
                value={selectedDomain}
                onChange={(e) => handleDomainSelect(e.target.value)}
                className="w-full py-2 px-3 text-sm text-gray-700 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors cursor-pointer"
              >
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="py-2 px-5 text-sm font-semibold text-white rounded-lg transition-colors cursor-pointer shrink-0"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              Search Talent
            </button>
          </form>

          {/* Quick Domain Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100">
            <span className="text-xs font-semibold text-gray-500 flex items-center gap-1 mr-1">
              <Filter className="h-3 w-3" /> Categories:
            </span>
            {DOMAINS.map((d) => {
              const isActive = selectedDomain === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleDomainSelect(d.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#1B3A6B] text-white shadow-2xs"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}

            {(selectedDomain !== "all" || searchQuery) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold ml-auto flex items-center gap-1 cursor-pointer transition-colors"
              >
                <X className="h-3 w-3" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-medium text-gray-500">
            Showing <span className="font-bold text-gray-800">{filteredFreelancers.length}</span> of{" "}
            {VERIFIED_FREELANCERS.length} verified professionals
            {selectedDomain !== "all" && (
              <span> in <span className="font-semibold text-blue-700">{DOMAINS.find(d => d.id === selectedDomain)?.label}</span></span>
            )}
            {searchQuery && (
              <span> matching &ldquo;<span className="font-semibold text-gray-800">{searchQuery}</span>&rdquo;</span>
            )}
          </p>
        </div>

        {/* Talent List */}
        {filteredFreelancers.length > 0 ? (
          <div className="space-y-4">
            {filteredFreelancers.map((fl) => (
              <div
                key={fl.id}
                className="rounded-xl border border-gray-200 bg-white p-6 hover:border-gray-300 hover:shadow-xs transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                  {/* Left Profile Info */}
                  <div className="flex items-start gap-4 flex-1">
                    <div
                      className="h-13 w-13 rounded-full flex items-center justify-center text-white font-bold text-base shrink-0 shadow-xs"
                      style={{
                        background: "linear-gradient(135deg, #1B3A6B 0%, #2563EB 100%)",
                      }}
                    >
                      {fl.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/freelancers/${fl.id}`}
                          className="text-base font-bold text-gray-900 hover:text-[#1B3A6B] hover:underline"
                        >
                          {fl.name}
                        </Link>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="h-3 w-3 text-blue-600" />
                          Verified Pro
                        </span>
                        <span className="text-[11px] font-medium text-gray-500 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-full capitalize">
                          {DOMAINS.find(d => d.id === fl.domain)?.label}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm font-medium text-gray-700">
                        {fl.headline}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 pt-0.5">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-gray-400" /> {fl.country}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-gray-800 font-semibold">
                          <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                          {fl.rating} ({fl.reviews_count} reviews)
                        </span>
                        <span>•</span>
                        <span>{fl.projects_completed} contracts completed</span>
                      </div>

                      <p className="text-xs text-gray-600 leading-relaxed pt-2 max-w-2xl">
                        {fl.bio}
                      </p>

                      {/* Compact Verified Credential Badges */}
                      <div className="pt-2">
                        <VerifiedCredentialBadge
                          credentials={[
                            {
                              certificateId: fl.top_assessment.cert_id,
                              skillName: fl.top_assessment.skill,
                              score: fl.top_assessment.score,
                              grade: fl.top_assessment.rank,
                              status: "active",
                            },
                          ]}
                          maxVisible={2}
                          showScore={true}
                        />
                      </div>

                      {/* Skill Tags */}
                      <div className="flex flex-wrap gap-1.5 pt-3">
                        {fl.skills.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setSearchQuery(s);
                              updateFilters(s, selectedDomain);
                            }}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Action & Rate Box */}
                  <div className="md:text-right shrink-0 flex flex-col justify-between pt-4 md:pt-0 border-t md:border-t-0 border-gray-100 min-w-[140px]">
                    <div>
                      <span className="text-2xl font-bold text-gray-900 block">
                        {formatCurrency(
                          parseFloat(fl.hourly_rate.replace(/[^0-9.]/g, "")) || 85,
                          { fromCurrency: "USD" }
                        )}
                      </span>
                      <span className="text-[11px] text-gray-400 uppercase tracking-wide">
                        per hour ({currency})
                      </span>
                    </div>

                    <div className="flex md:flex-col gap-2 pt-4">
                      <Link
                        href={`/dashboard/client/projects/new?freelancer=${fl.id}`}
                        className="inline-flex items-center justify-center py-2 px-4 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer text-center"
                        style={{ backgroundColor: "#1B3A6B" }}
                      >
                        Hire Talent
                      </Link>
                      <Link
                        href={`/freelancers/${fl.id}`}
                        className="inline-flex items-center justify-center py-2 px-4 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors text-center"
                      >
                        View Full Profile
                      </Link>
                      <Link
                        href={`/verify/certificate/${fl.top_assessment.cert_id}`}
                        className="inline-flex items-center justify-center py-1.5 px-3 rounded-lg text-[11px] font-semibold text-blue-700 hover:underline text-center"
                      >
                        Certificate Details
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-16 px-4 bg-white border border-gray-200 rounded-xl space-y-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 mb-2">
              <Search className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">
              No verified professionals found
            </h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              We couldn&apos;t find any freelancers matching your search &ldquo;
              <span className="font-semibold text-gray-700">{searchQuery || selectedDomain}</span>
              &rdquo;. Try searching for different skills or clear the filters.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FreelancersPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-white py-16 text-center text-sm text-gray-400">
          Loading verified professionals...
        </div>
      }
    >
      <FreelancersContent />
    </React.Suspense>
  );
}
