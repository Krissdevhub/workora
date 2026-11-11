"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  Clock,
  Building2,
  CheckCircle2,
  Lock,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck,
  Sparkles,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ProjectItem {
  id: string;
  title: string;
  description: string;
  budget_min: number;
  budget_max: number;
  currency: string;
  project_type: string;
  experience_level: string;
  proposal_count: number;
  created_at: string;
  category: string;
  categorySlug: string;
  is_sample: boolean;
  sample_badge: string | null;
  client: {
    id: string;
    name: string;
    client_type: string;
    country: string;
    is_verified: boolean;
  };
}

interface BrowseProjectsClientViewProps {
  initialProjects: ProjectItem[];
  totalCount: number;
  categories: Array<{ id: string; name: string; slug: string }>;
  currentPage: number;
  pageSize: number;
  user: any | null;
  searchParams: {
    q?: string;
    category?: string;
    type?: string;
    experience?: string;
    sort?: string;
    pageSize?: string;
    project?: string;
  };
}

export default function BrowseProjectsClientView({
  initialProjects,
  totalCount,
  categories,
  currentPage,
  pageSize,
  user,
  searchParams,
}: BrowseProjectsClientViewProps) {
  const router = useRouter();
  const searchParamsHook = useSearchParams();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = React.useState(searchParams.q || "");
  const [selectedCategory, setSelectedCategory] = React.useState(searchParams.category || "all");
  const [selectedType, setSelectedType] = React.useState(searchParams.type || "all");
  const [selectedExperience, setSelectedExperience] = React.useState(searchParams.experience || "all");
  const [selectedSort, setSelectedSort] = React.useState(searchParams.sort || "newest");
  const [selectedPageSize, setSelectedPageSize] = React.useState(pageSize.toString());

  // Modal State for Controlled Project Access
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [selectedProjectForAuth, setSelectedProjectForAuth] = React.useState<ProjectItem | null>(null);

  // Auto-open modal if URL has ?project=
  React.useEffect(() => {
    const directProjectId = searchParams.project || searchParamsHook?.get("project");
    if (directProjectId && !user) {
      const target = initialProjects.find((p) => p.id === directProjectId);
      if (target) {
        setSelectedProjectForAuth(target);
        setAuthModalOpen(true);
      }
    }
  }, [searchParams.project, searchParamsHook, user, initialProjects]);

  function handleFilterChange(updates: Record<string, string>) {
    const params = new URLSearchParams(window.location.search);
    for (const [key, val] of Object.entries(updates)) {
      if (!val || val === "all") {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    }
    // Reset to page 1 on filter modification
    params.set("page", "1");
    router.push(`/browse-projects?${params.toString()}`);
  }

  function handlePageChange(newPage: number) {
    const params = new URLSearchParams(window.location.search);
    params.set("page", newPage.toString());
    router.push(`/browse-projects?${params.toString()}`);
  }

  function handleProjectClick(project: ProjectItem) {
    if (!user) {
      setSelectedProjectForAuth(project);
      setAuthModalOpen(true);
      return;
    }

    router.push(`/dashboard/freelancer/projects/${project.id}`);
  }

  const totalPages = Math.ceil(totalCount / pageSize) || 1;
  const startItem = totalCount > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(totalCount, currentPage * pageSize);

  const targetAuthUrl = selectedProjectForAuth
    ? `/dashboard/freelancer/proposals/new?project=${selectedProjectForAuth.id}`
    : `/browse-projects`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#1B3A6B] mb-2">
            <Sparkles className="h-3.5 w-3.5 text-[#1B3A6B]" />
            <span>Marketplace Discovery</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1915]">
            Discover Freelance Opportunities
          </h1>
          <p className="text-xs sm:text-sm text-[#7A7670] mt-1">
            Explore verified enterprise contracts with milestone payment protection, zero bidding fees, and flat 5% take-rate.
          </p>
        </div>

        {/* Controlled Access notice */}
        {!user && (
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-xs text-amber-900 flex items-center gap-2 max-w-sm">
            <Lock className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              <strong>Controlled Access:</strong> Protected project specs and client terms require an authenticated Workora account.
            </span>
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
        {/* Search & Main Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by role, framework, technology, architecture..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleFilterChange({ q: searchQuery });
                }
              }}
              className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                handleFilterChange({ category: e.target.value });
              }}
              className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
            >
              <option value="all">All Technical Domains</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedSort}
              onChange={(e) => {
                setSelectedSort(e.target.value);
                handleFilterChange({ sort: e.target.value });
              }}
              className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="budget-high">Sort: Budget (High to Low)</option>
              <option value="budget-low">Sort: Budget (Low to High)</option>
              <option value="proposals">Sort: Most Proposals</option>
            </select>
          </div>
        </div>

        {/* Secondary Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-gray-100 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500">Contract Type:</span>
              <select
                value={selectedType}
                onChange={(e) => {
                  setSelectedType(e.target.value);
                  handleFilterChange({ type: e.target.value });
                }}
                className="text-xs border border-gray-200 rounded px-2 py-1 bg-white"
              >
                <option value="all">Any Type</option>
                <option value="fixed">Fixed Price</option>
                <option value="hourly">Hourly Rate</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-gray-500">Experience:</span>
              <select
                value={selectedExperience}
                onChange={(e) => {
                  setSelectedExperience(e.target.value);
                  handleFilterChange({ experience: e.target.value });
                }}
                className="text-xs border border-gray-200 rounded px-2 py-1 bg-white"
              >
                <option value="all">All Levels</option>
                <option value="entry">Entry Level</option>
                <option value="intermediate">Intermediate</option>
                <option value="expert">Expert</option>
              </select>
            </div>
          </div>

          {/* Results Count & Page Size Selector */}
          <div className="flex items-center gap-3 text-gray-500">
            <span>
              Showing <strong>{startItem}-{endItem}</strong> of <strong>{totalCount}</strong> opportunities
            </span>
            <div className="flex items-center gap-1">
              <span>Per page:</span>
              <select
                value={selectedPageSize}
                onChange={(e) => {
                  setSelectedPageSize(e.target.value);
                  handleFilterChange({ pageSize: e.target.value });
                }}
                className="text-xs border border-gray-200 rounded px-1.5 py-0.5 bg-white font-semibold"
              >
                <option value="20">20</option>
                <option value="50">50</option>
                <option value="75">75</option>
                <option value="100">100</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Projects Stream */}
      {initialProjects.length === 0 ? (
        <div className="card p-12 text-center bg-white border border-[#E5E3DC] space-y-3">
          <div className="h-12 w-12 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto">
            <Search className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-base text-[#1A1915]">No projects found</h3>
          <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
            Try adjusting your search keywords, technical domain category, or experience level filters.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
              setSelectedType("all");
              setSelectedExperience("all");
              setSelectedSort("newest");
              router.push("/browse-projects");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {initialProjects.map((proj) => {
            const isHourly = proj.project_type === "hourly";
            const budgetText = isHourly
              ? `$${proj.budget_min || 0} - $${proj.budget_max || 0} /hr`
              : `$${Number(proj.budget_min || proj.budget_max || 0).toLocaleString()} USD`;

            return (
              <div
                key={proj.id}
                onClick={() => handleProjectClick(proj)}
                className="card p-6 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B]/40 hover:shadow-sm transition-all cursor-pointer space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="blue" size="sm">
                        {proj.category}
                      </Badge>
                      <Badge variant="outline" size="sm" className="capitalize">
                        {isHourly ? "Hourly Rate" : "Fixed Price"}
                      </Badge>
                      <Badge variant="outline" size="sm" className="capitalize">
                        {proj.experience_level}
                      </Badge>
                      <span className="text-xs text-gray-400 flex items-center gap-1 ml-auto sm:ml-0">
                        <Clock className="h-3 w-3" />
                        {new Date(proj.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-[#1A1915] hover:text-[#1B3A6B] transition-colors leading-snug">
                      {proj.title}
                    </h2>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <span className="text-xl font-black text-gray-900 block">
                      {budgetText}
                    </span>
                    <span className="text-[11px] text-blue-700 font-semibold block">
                      {isHourly ? "Hourly Engagement" : "Milestone Contract"}
                    </span>
                  </div>
                </div>

                {/* Description Snippet */}
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-2">
                  {proj.description}
                </p>

                {/* Footer Meta */}
                <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-3.5 w-3.5 text-[#1B3A6B]" />
                    <span className="font-semibold text-gray-800">
                      {proj.client.name}
                    </span>
                    {proj.client.is_verified && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                    )}
                    <span>•</span>
                    <span>{proj.client.country}</span>
                    <span>•</span>
                    <span>{proj.proposal_count} proposals</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleProjectClick(proj);
                      }}
                      className="bg-[#1B3A6B] hover:bg-[#152e55] text-white font-semibold"
                    >
                      {user ? "Apply Now" : "Unlock Details"} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[#E5E3DC] pt-6">
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => handlePageChange(currentPage - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Previous
          </Button>

          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .slice(Math.max(0, currentPage - 3), Math.min(totalPages, currentPage + 2))
              .map((pNum) => (
                <button
                  key={pNum}
                  onClick={() => handlePageChange(pNum)}
                  className={`h-8 w-8 rounded-lg text-xs font-semibold transition-all ${
                    currentPage === pNum
                      ? "bg-[#1B3A6B] text-white shadow-xs"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {pNum}
                </button>
              ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
          >
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}

      {/* CONTROLLED PROJECT ACCESS MODAL (Unauthenticated Guests) */}
      {authModalOpen && selectedProjectForAuth && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 sm:p-8 border border-gray-200 animate-in fade-in zoom-in-95 duration-150 space-y-6">
            <div className="flex items-start justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-[#1B3A6B]">
                  <Lock className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900">
                    Protected Project Opportunity
                  </h3>
                  <p className="text-xs text-gray-500">
                    Authentication required to access client specifications
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Target Project Card */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200/80 space-y-2 text-xs">
              <span className="font-bold text-gray-900 text-sm block">
                {selectedProjectForAuth.title}
              </span>
              <div className="flex flex-wrap items-center gap-3 text-gray-600">
                <span className="font-semibold text-emerald-700">
                  {selectedProjectForAuth.project_type === "hourly"
                    ? `$${selectedProjectForAuth.budget_min} - $${selectedProjectForAuth.budget_max}/hr`
                    : `$${Number(selectedProjectForAuth.budget_min || selectedProjectForAuth.budget_max).toLocaleString()} USD`}
                </span>
                <span>•</span>
                <span>{selectedProjectForAuth.category}</span>
                <span>•</span>
                <span>{selectedProjectForAuth.client.country}</span>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Workora enforces strict client data privacy and milestone accounting security. Unauthenticated visitors may discover opportunities, but full deliverables, architecture requirements, and proposal submission are protected.
            </p>

            {/* Actions: Log In, Create Account, Continue Browsing */}
            <div className="space-y-2.5 pt-2">
              <Link
                href={`/login?redirectTo=${encodeURIComponent(targetAuthUrl)}`}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-xs transition-colors"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                Log In to Review Project &amp; Apply
              </Link>

              <Link
                href={`/signup?redirectTo=${encodeURIComponent(targetAuthUrl)}`}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-[#1B3A6B] bg-blue-50 hover:bg-blue-100/70 border border-blue-200 transition-colors"
              >
                Create Account (Includes 20 Free Launch Bids)
              </Link>

              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="w-full text-center py-2 text-xs font-semibold text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                Continue Browsing Discovery Stream
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
