"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  ShieldCheck,
  Star,
  MapPin,
  Filter,
  X,
  Users,
} from "lucide-react";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { VerifiedCredentialBadge } from "@/components/certificates/VerifiedCredentialBadge";
import type { PublicFreelancerDirectoryItem } from "@/app/actions/projects";

const DOMAINS = [
  { id: "all", label: "All Domains" },
  { id: "web", label: "Web Development" },
  { id: "mobile", label: "Mobile Apps" },
  { id: "design", label: "UI/UX Design" },
  { id: "cloud", label: "DevOps & Cloud" },
  { id: "data", label: "Data Science & AI" },
];

export default function FreelancersDirectoryView({
  initialFreelancers,
}: {
  initialFreelancers: PublicFreelancerDirectoryItem[];
}) {
  const { formatCurrency, currency } = useCurrency();
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialQuery = searchParams?.get("q") || "";
  const initialDomain = searchParams?.get("domain") || "all";

  const [searchQuery, setSearchQuery] = React.useState(initialQuery);
  const [selectedDomain, setSelectedDomain] = React.useState(initialDomain);

  React.useEffect(() => {
    if (searchParams) {
      setSearchQuery(searchParams.get("q") || "");
      setSelectedDomain(searchParams.get("domain") || "all");
    }
  }, [searchParams]);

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

  const filteredFreelancers = React.useMemo(() => {
    return (initialFreelancers || []).filter((fl) => {
      if (selectedDomain !== "all") {
        const domainKeywords: Record<string, string[]> = {
          web: ["react", "next", "typescript", "javascript", "node", "web", "frontend", "fullstack"],
          mobile: ["flutter", "react native", "ios", "android", "mobile", "swift", "kotlin"],
          design: ["figma", "ui", "ux", "design", "tailwind", "product design"],
          cloud: ["aws", "gcp", "docker", "kubernetes", "terraform", "devops", "cloud"],
          data: ["python", "sql", "postgres", "ml", "ai", "data", "etl", "analytics"],
        };
        const keys = domainKeywords[selectedDomain] || [selectedDomain];
        const haystack = `${fl.headline} ${fl.bio} ${fl.skills.join(" ")}`.toLowerCase();
        if (!keys.some((k) => haystack.includes(k))) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = fl.name.toLowerCase().includes(q);
        const matchesHeadline = fl.headline.toLowerCase().includes(q);
        const matchesBio = fl.bio.toLowerCase().includes(q);
        const matchesCountry = fl.country.toLowerCase().includes(q);
        const matchesSkills = fl.skills.some((s) => s.toLowerCase().includes(q));
        const matchesCreds = fl.credentials.some((c) => c.skillName.toLowerCase().includes(q));

        if (
          !matchesName &&
          !matchesHeadline &&
          !matchesBio &&
          !matchesCountry &&
          !matchesSkills &&
          !matchesCreds
        ) {
          return false;
        }
      }

      return true;
    });
  }, [initialFreelancers, searchQuery, selectedDomain]);

  const hasActiveFilter = selectedDomain !== "all" || Boolean(searchQuery.trim());

  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-10">
        <div className="container-weyvora">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-xs font-semibold text-blue-700 mb-3">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              Freelancers Directory
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Discover Approved Professionals
            </h1>
            <p className="text-sm text-gray-500 mt-1 leading-relaxed">
              Browse specialists vetted through WEYVORA profile review and proctored skill assessments.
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

            {hasActiveFilter && (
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
        {initialFreelancers.length > 0 && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-medium text-gray-500">
              Showing <span className="font-bold text-gray-800">{filteredFreelancers.length}</span> of{" "}
              {initialFreelancers.length} approved {initialFreelancers.length === 1 ? "professional" : "professionals"}
            </p>
          </div>
        )}

        {/* Talent List or Empty State */}
        {filteredFreelancers.length > 0 ? (
          <div className="space-y-4">
            {filteredFreelancers.map((fl) => (
              <div
                key={fl.id}
                className="rounded-xl border border-gray-200 bg-white p-6 hover:border-gray-300 hover:shadow-xs transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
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
                        .filter(Boolean)
                        .slice(0, 2)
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
                        {fl.isIdentityVerified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                            <ShieldCheck className="h-3 w-3 text-blue-600" />
                            Verified ID
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm font-medium text-gray-700">
                        {fl.headline}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 pt-0.5">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-gray-400" /> {fl.country}
                        </span>
                        {fl.reviewCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-gray-800 font-semibold">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {fl.rating.toFixed(2)} ({fl.reviewCount}{" "}
                              {fl.reviewCount === 1 ? "review" : "reviews"})
                            </span>
                          </>
                        )}
                        {fl.completedProjects > 0 && (
                          <>
                            <span>•</span>
                            <span>{fl.completedProjects} completed contracts</span>
                          </>
                        )}
                      </div>

                      {fl.bio && (
                        <p className="text-xs text-gray-500 leading-relaxed pt-1 line-clamp-2">
                          {fl.bio}
                        </p>
                      )}

                      {fl.credentials.length > 0 && (
                        <div className="pt-2">
                          <VerifiedCredentialBadge credentials={fl.credentials} showScore={true} />
                        </div>
                      )}

                      {fl.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2">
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
                      )}
                    </div>
                  </div>

                  <div className="md:text-right shrink-0 flex flex-col justify-between pt-4 md:pt-0 border-t md:border-t-0 border-gray-100 min-w-[140px]">
                    <div>
                      <span className="text-2xl font-bold text-gray-900 block">
                        {fl.hourlyRate !== null
                          ? formatCurrency(fl.hourlyRate, { fromCurrency: fl.currency || "USD" })
                          : "—"}
                      </span>
                      <span className="text-[11px] text-gray-400 uppercase tracking-wide">
                        {fl.hourlyRate !== null ? `per hour (${currency})` : "Rate negotiable"}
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
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4 bg-white border border-gray-200 rounded-xl space-y-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#1B3A6B] mb-2">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">
              Early access: we are onboarding our first vetted professionals.
            </h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              {hasActiveFilter
                ? "No profiles matched your current filters. You can reset filters or post a project — our team will review it and match freelancers within 2 business days."
                : "Early access is free. Post a project and our team will personally review it, match vetted freelancers, and contact you within 2 business days."}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <Link
                href="/signup?role=client"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                Post a Project Free
              </Link>
              <Link
                href="/signup?role=freelancer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
              >
                Apply as a Specialist
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
