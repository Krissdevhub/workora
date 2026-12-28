import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Search,
  CheckCircle2,
  Clock,
  Shield,
  ArrowRight,
  SlidersHorizontal,
  RotateCcw,
  Bookmark,
} from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import SortSelect from "@/components/projects/SortSelect";
import { SaveProjectButton } from "@/components/freelancer/SaveProjectButton";
import {
  isSampleProject,
  isTestProject,
  isEligibleMarketplaceProject,
  cleanProjectDescription,
  applyEligibleProjectsFilter,
} from "@/lib/marketplace/projectEligibility";

export const metadata = {
  title: "Browse Projects | Freelancer Workspace | WEYVORA",
  description:
    "Explore verified fixed-price and hourly contracts with milestone payment protection and a flat 5% platform fee.",
};

interface SearchParamsProps {
  searchParams?: Promise<{
    q?: string | string[];
    category?: string | string[];
    type?: string | string[];
    experience?: string | string[];
    sort?: string | string[];
  }>;
}

function getSingleString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return (value[0] || "").trim();
  }
  if (typeof value === "string") {
    return value.trim();
  }
  return "";
}

function sanitizeSearchQuery(input: string): string {
  if (!input || typeof input !== "string") return "";
  return input.replace(/[,()[\]"'\\%;]/g, " ").replace(/\s+/g, " ").trim();
}

async function resolveCategoryIds(supabase: any, categoryInput?: string): Promise<string[] | null> {
  if (!categoryInput) return null;
  const input = categoryInput.toLowerCase().trim();
  if (!input || input === "all") return null;

  const { data: allCategories } = await supabase
    .from("categories")
    .select("id, name, slug");
  if (!allCategories || allCategories.length === 0) return null;

  const matchedIds: string[] = [];

  for (const cat of allCategories) {
    const slug = (cat.slug || "").toLowerCase();
    const name = (cat.name || "").toLowerCase();

    if (input === "web" || input === "web-development") {
      if (slug.includes("web") || name.includes("web")) matchedIds.push(cat.id);
    } else if (
      input === "mobile" ||
      input === "mobile-apps" ||
      input === "mobile-development"
    ) {
      if (slug.includes("mobile") || name.includes("mobile")) matchedIds.push(cat.id);
    } else if (
      input === "design" ||
      input === "design-creative" ||
      input === "ui-ux-design" ||
      input === "graphic-design"
    ) {
      if (slug.includes("design") || name.includes("design") || slug.includes("ui-ux")) {
        matchedIds.push(cat.id);
      }
    } else if (
      input === "data" ||
      input === "data-science" ||
      input === "data-science-ai"
    ) {
      if (slug.includes("data") || name.includes("data")) matchedIds.push(cat.id);
    } else if (
      input === "devops" ||
      input === "cloud" ||
      input === "devops-cloud"
    ) {
      if (slug.includes("devops") || slug.includes("cloud") || name.includes("devops")) {
        matchedIds.push(cat.id);
      }
    } else if (
      input === "writing" ||
      input === "content-writing" ||
      input === "writing-content"
    ) {
      if (slug.includes("writing") || name.includes("writing")) matchedIds.push(cat.id);
    } else {
      if (cat.id === categoryInput || slug === input || name === input) {
        matchedIds.push(cat.id);
      }
    }
  }

  return matchedIds.length > 0 ? matchedIds : null;
}

function formatRelativeTime(dateString?: string) {
  if (!dateString) return "Recently";
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export default async function FreelancerBrowseProjectsPage({ searchParams }: SearchParamsProps) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  // 1. Strict Server-Side Role Check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/freelancer/projects");
  }

  const { data: userProfile } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (userProfile?.role === "client") {
    redirect("/dashboard/client");
  }

  // Fetch active (non-withdrawn) bids for this freelancer to prevent duplicate Apply Now CTAs
  const activeProposalProjectIds = new Set<string>();
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (flProfile?.id) {
    const { data: myProposals } = await adminClient
      .from("proposals")
      .select("project_id, status")
      .eq("freelancer_id", flProfile.id)
      .neq("status", "withdrawn");

    for (const p of myProposals || []) {
      if (p.project_id) activeProposalProjectIds.add(p.project_id);
    }
  }

  // 2. Parse & Sanitize Search Parameters
  const params = await searchParams;
  const q = getSingleString(params?.q);
  const selectedCat = getSingleString(params?.category);
  const selectedType = getSingleString(params?.type);
  const rawSort = getSingleString(params?.sort).toLowerCase() || "newest";

  const isHighToLow =
    rawSort === "budget-high" ||
    rawSort === "budget_high" ||
    rawSort === "high-to-low" ||
    rawSort === "high_to_low" ||
    rawSort === "budget_desc" ||
    rawSort === "high";

  const isLowToHigh =
    rawSort === "budget-low" ||
    rawSort === "budget_low" ||
    rawSort === "low-to-high" ||
    rawSort === "low_to_high" ||
    rawSort === "budget_asc" ||
    rawSort === "low";

  const normalizedSort = isHighToLow
    ? "budget-high"
    : isLowToHigh
    ? "budget-low"
    : "newest";

  const expParam = params?.experience;
  let selectedExperiences: string[] = [];
  if (Array.isArray(expParam)) {
    selectedExperiences = expParam.map((e) => e.toLowerCase().trim()).filter(Boolean);
  } else if (typeof expParam === "string" && expParam.trim()) {
    selectedExperiences = expParam.split(",").map((e) => e.toLowerCase().trim()).filter(Boolean);
  }

  // 3. Construct Live Database Query with Authoritative Marketplace Filter
  let query = adminClient
    .from("projects")
    .select(
      `
      id,
      title,
      description,
      budget_min,
      budget_max,
      currency,
      project_type,
      experience_level,
      proposal_count,
      created_at,
      status,
      category_id,
      categories(id, name, slug),
      client:client_id(id, full_name, company_name, country, is_verified, total_spent),
      project_skills(skills(name))
    `
    );

  // Apply authoritative marketplace eligibility rules server-side
  query = applyEligibleProjectsFilter(query, { allowSamples: false });

  // Keyword search
  if (q) {
    const cleanQ = sanitizeSearchQuery(q);
    if (cleanQ) {
      query = query.or(`title.ilike.%${cleanQ}%,description.ilike.%${cleanQ}%`);
    }
  }

  // Category filter
  if (selectedCat && selectedCat !== "all") {
    const categoryIds = await resolveCategoryIds(adminClient, selectedCat);
    if (categoryIds && categoryIds.length > 0) {
      query = query.in("category_id", categoryIds);
    } else {
      query = query.eq("category_id", "00000000-0000-0000-0000-000000000000");
    }
  }

  // Contract type filter
  if (selectedType && selectedType !== "all") {
    const normalizedType = selectedType.toLowerCase().includes("hour")
      ? "hourly"
      : selectedType.toLowerCase().includes("fix")
      ? "fixed"
      : selectedType.toLowerCase();
    query = query.eq("project_type", normalizedType);
  }

  // Experience level filter
  if (selectedExperiences.length > 0) {
    query = query.in("experience_level", selectedExperiences);
  }

  // Ordering
  if (normalizedSort === "budget-high") {
    query = query
      .order("budget_max", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
  } else if (normalizedSort === "budget-low") {
    query = query
      .order("budget_min", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data: dbProjects, error: queryError } = await query;
  if (queryError) {
    console.error("Freelancer projects query error:", queryError.message);
  }

  const projectsList = (dbProjects || [])
    .filter((p: any) => isEligibleMarketplaceProject(p, { allowSamples: false }))
    .map((p: any) => {
      const isHourly = p.project_type === "hourly";
      const budgetMin = Number(p.budget_min || 0);
      const budgetMax = Number(p.budget_max || 0);
      const currency = p.currency || "USD";
      const currencySymbol = currency === "EUR" ? "€" : currency === "GBP" ? "£" : currency === "INR" ? "₹" : "$";

      let budgetDisplay = "";
      if (isHourly) {
        budgetDisplay = budgetMax > 0
          ? `${currencySymbol}${budgetMin} - ${currencySymbol}${budgetMax}/hr`
          : `${currencySymbol}${budgetMin}/hr`;
      } else {
        budgetDisplay = budgetMax > 0
          ? `${currencySymbol}${budgetMin.toLocaleString()} - ${currencySymbol}${budgetMax.toLocaleString()}`
          : `${currencySymbol}${budgetMin.toLocaleString()}`;
      }

      const rawExp = (p.experience_level || "intermediate").toLowerCase();
      const expDisplay =
        rawExp === "expert" ? "Expert" : rawExp === "entry" ? "Entry Level" : "Intermediate";

      const extractedSkills: string[] = Array.isArray(p.project_skills)
        ? p.project_skills
            .map((ps: any) => ps?.skills?.name)
            .filter((name: any): name is string => typeof name === "string")
        : [];

      const clientSpent = Number(p.client?.total_spent || 0);

      return {
        id: p.id,
        title: p.title,
        description: cleanProjectDescription(p.description),
        category: p.categories?.name || "General",
        categorySlug: p.categories?.slug || "general",
        project_type: isHourly ? "Hourly Rate" : "Fixed Price",
        budget: budgetDisplay,
        experience_level: expDisplay,
        skills: extractedSkills.length > 0 ? extractedSkills : [],
        proposals_count: p.proposal_count || 0,
        is_sample: false,
        sample_badge: null,
        client: {
          name:
            p.client?.company_name ||
            (p.client?.is_verified ? "Verified Client" : "Enterprise Client"),
          client_type: p.client?.is_verified ? "Verified Client" : "Enterprise Client",
          country: p.client?.country || "Global",
          verified: Boolean(p.client?.is_verified),
          total_spent: clientSpent > 0 ? `$${clientSpent.toLocaleString()} spent` : "$0 spent",
        },
        posted_at: formatRelativeTime(p.created_at),
      };
    });

  const hasActiveFilters =
    Boolean(q) ||
    Boolean(selectedCat && selectedCat !== "all") ||
    Boolean(selectedType && selectedType !== "all") ||
    selectedExperiences.length > 0;

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="border-b border-gray-200 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-100 text-xs font-semibold text-blue-700 mb-2">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600"></span>
              Verified Contract Stream
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Browse Available Projects
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Active freelance contracts with milestone payment protection, zero bidding fees, and a transparent 5% platform commission.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <Link
              href="/dashboard/freelancer/saved-projects"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors shadow-2xs"
            >
              <Bookmark className="h-3.5 w-3.5 text-blue-700" />
              <span>Saved Projects</span>
            </Link>
            <Link
              href="/dashboard/freelancer/proposals"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors shadow-2xs"
            >
              <span>My Submitted Proposals</span>
              <ArrowRight className="h-3.5 w-3.5 text-gray-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* Unified Search & Filter Form */}
      <form id="browse-filter-form" method="GET" action="/dashboard/freelancer/projects">
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-xs">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Search contracts by framework, deliverable, or skill..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
              />
            </div>

            {/* Category Dropdown */}
            <select
              name="category"
              defaultValue={selectedCat}
              aria-label="Filter by Category"
              className="py-2 px-3 text-sm text-gray-700 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 font-medium"
            >
              <option value="">All Categories</option>
              <option value="web-development">Web Development</option>
              <option value="mobile-development">Mobile Apps</option>
              <option value="design">Design & Creative</option>
              <option value="data-science-ai">Data Science & AI</option>
              <option value="devops-cloud">DevOps & Cloud</option>
              <option value="content-writing">Writing & Content</option>
            </select>

            {/* Contract Type Dropdown */}
            <select
              name="type"
              defaultValue={selectedType}
              aria-label="Filter by Contract Type"
              className="py-2 px-3 text-sm text-gray-700 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 font-medium"
            >
              <option value="">All Contract Types</option>
              <option value="fixed">Fixed Price</option>
              <option value="hourly">Hourly Rate</option>
            </select>

            {/* Preserve Current Sort */}
            <input type="hidden" name="sort" value={normalizedSort} />

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="py-2 px-5 text-sm font-semibold text-white rounded-lg transition-colors cursor-pointer shrink-0 shadow-xs hover:opacity-95"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                Filter
              </button>
              {hasActiveFilters && (
                <Link
                  href="/dashboard/freelancer/projects"
                  className="py-2 px-3 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
                  title="Reset all filters"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Active Filter Badges */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mb-6 text-xs">
            <span className="font-semibold text-gray-500 uppercase tracking-wider text-[11px]">
              Active Filters:
            </span>
            {q && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-medium">
                Search: &ldquo;{q}&rdquo;
              </span>
            )}
            {selectedCat && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-medium capitalize">
                Category: {selectedCat.replace(/-/g, " ")}
              </span>
            )}
            {selectedType && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium capitalize">
                Type: {selectedType === "hourly" ? "Hourly Rate" : "Fixed Price"}
              </span>
            )}
            {selectedExperiences.map((exp) => (
              <span
                key={exp}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium capitalize"
              >
                Level: {exp}
              </span>
            ))}
            <Link
              href="/dashboard/freelancer/projects"
              className="text-blue-600 hover:text-blue-800 hover:underline font-semibold ml-2 inline-flex items-center gap-1"
            >
              Clear all filters
            </Link>
          </div>
        )}

        {/* Main Grid: Filters + Project Stream */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Filters */}
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-200 p-5 bg-white space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-600 flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-gray-400" />
                  Refine Results
                </span>
                {hasActiveFilters && (
                  <Link
                    href="/dashboard/freelancer/projects"
                    className="text-[11px] text-blue-600 hover:underline font-medium"
                  >
                    Reset All
                  </Link>
                )}
              </div>

              {/* Experience Checkboxes (linked to form) */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Experience Level
                </h4>
                <div className="space-y-2 text-xs text-gray-600">
                  <label className="flex items-center gap-2 cursor-pointer hover:text-gray-900 select-none">
                    <input
                      form="browse-filter-form"
                      type="checkbox"
                      name="experience"
                      value="expert"
                      defaultChecked={selectedExperiences.includes("expert")}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium text-gray-800">Expert</span>
                    <span className="text-gray-400 text-[11px] ml-auto">($$$)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer hover:text-gray-900 select-none">
                    <input
                      form="browse-filter-form"
                      type="checkbox"
                      name="experience"
                      value="intermediate"
                      defaultChecked={selectedExperiences.includes("intermediate")}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium text-gray-800">Intermediate</span>
                    <span className="text-gray-400 text-[11px] ml-auto">($$)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer hover:text-gray-900 select-none">
                    <input
                      form="browse-filter-form"
                      type="checkbox"
                      name="experience"
                      value="entry"
                      defaultChecked={selectedExperiences.includes("entry")}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium text-gray-800">Entry Level</span>
                    <span className="text-gray-400 text-[11px] ml-auto">($)</span>
                  </label>
                </div>
              </div>

              {/* Quick Category Navigation */}
              <div className="space-y-2.5 pt-3 border-t border-gray-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Categories
                </h4>
                <div className="flex flex-col space-y-1 text-xs">
                  {[
                    { slug: "", label: "All Categories" },
                    { slug: "web-development", label: "Web Development" },
                    { slug: "mobile-development", label: "Mobile Apps" },
                    { slug: "design", label: "Design & Creative" },
                    { slug: "data-science-ai", label: "Data Science & AI" },
                    { slug: "devops-cloud", label: "DevOps & Cloud" },
                    { slug: "content-writing", label: "Writing & Content" },
                  ].map((cat) => {
                    const isSelected = selectedCat === cat.slug;
                    return (
                      <Link
                        key={cat.slug || "all"}
                        href={`/dashboard/freelancer/projects?category=${cat.slug}${selectedType ? `&type=${selectedType}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                        className={`py-1.5 px-2 rounded-md transition-colors flex items-center justify-between ${
                          isSelected
                            ? "bg-blue-50 text-blue-700 font-semibold"
                            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                        }`}
                      >
                        <span>{cat.label}</span>
                        {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Sidebar Apply Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  form="browse-filter-form"
                  className="w-full py-2 px-3 text-xs font-semibold text-white rounded-lg transition-colors cursor-pointer text-center block shadow-xs hover:opacity-95"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  Apply Sidebar Filters
                </button>
              </div>

              {/* WEYVORA Guarantee Box */}
              <div className="pt-2">
                <div className="p-3.5 rounded-lg bg-blue-50/60 border border-blue-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
                      <Shield className="h-3.5 w-3.5 text-blue-600" />
                      <span>The 5% Promise</span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      Pilot Gateway
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    WEYVORA only charges a flat 5% fee on approved milestones. Keep 95% of everything you earn. Milestone payments are held on the platform ledger under pilot sandbox escrow.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Project List Stream */}
          <div className="lg:col-span-3 space-y-3">
            {/* Results Count & Sorting Header */}
            <div className="flex items-center justify-between text-xs text-gray-500 pb-1">
              <span>
                Showing <strong className="text-gray-900">{projectsList.length}</strong> active published projects
              </span>
              <div className="flex items-center gap-2">
                <span className="text-gray-500 font-medium text-xs">Sort:</span>
                <SortSelect currentSort={normalizedSort} />
              </div>
            </div>

            {/* Empty State */}
            {projectsList.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white p-12 text-center space-y-4">
                <div className="h-12 w-12 rounded-full bg-gray-100 text-gray-400 mx-auto flex items-center justify-center">
                  <Search className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-gray-900">
                  No projects found matching your criteria
                </h3>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  Try adjusting your category, contract type, or experience level filters to discover more open contracts.
                </p>
                <div className="pt-2">
                  <Link
                    href="/dashboard/freelancer/projects"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors"
                    style={{ backgroundColor: "#1B3A6B" }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset All Filters
                  </Link>
                </div>
              </div>
            ) : (
              /* Projects Stream */
              projectsList.map((proj: any) => (
                <div
                  key={proj.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 hover:border-gray-300 hover:shadow-xs transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-2">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="badge badge-blue text-[11px] font-medium">{proj.category}</span>
                        <span className="badge badge-gray text-[11px] font-medium">{proj.project_type}</span>
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {proj.posted_at}
                        </span>
                      </div>

                      <h2 className="text-base font-semibold text-gray-900 hover:text-blue-700 transition-colors leading-snug">
                        <Link href={`/dashboard/freelancer/projects/${proj.id}`}>
                          {proj.title}
                        </Link>
                      </h2>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="text-lg font-bold text-gray-900 block">
                        {proj.budget}
                      </span>
                      <span className="text-[11px] text-gray-500 uppercase tracking-wide font-medium">
                        {proj.experience_level}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-2 mb-4">
                    {proj.description}
                  </p>

                  {/* Skills Row */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {proj.skills.map((skill: string) => (
                      <span
                        key={skill}
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  {/* Bottom Row */}
                  <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-800 flex items-center gap-1">
                        {proj.client.name}
                        {proj.client.verified && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                        )}
                      </span>
                      <span>•</span>
                      <span>{proj.client.country}</span>
                      <span>•</span>
                      <span>{proj.proposals_count} proposals</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <SaveProjectButton projectId={proj.id} />
                      {activeProposalProjectIds.has(proj.id) ? (
                        <Link
                          href="/dashboard/freelancer/proposals"
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#1B3A6B] bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors shadow-2xs"
                        >
                          Proposal Submitted <ArrowRight className="h-3 w-3" />
                        </Link>
                      ) : (
                        <Link
                          href={`/dashboard/freelancer/proposals/new?project=${proj.id}`}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors hover:opacity-90 shadow-2xs"
                          style={{ backgroundColor: "#1B3A6B" }}
                        >
                          Apply Now <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

