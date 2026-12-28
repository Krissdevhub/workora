"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  User,
  LogOut,
  LayoutDashboard,
  Briefcase,
  ChevronDown,
  FileCheck2,
  Bookmark,
  Award,
  DollarSign,
  Settings,
  Mail,
  Layers,
  Calendar,
  Star,
  HelpCircle,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/client";

export interface NavbarUser {
  id: string;
  email?: string;
  role: string;
  fullName: string;
  avatarUrl?: string | null;
  gender?: "male" | "female";
}

interface NavbarProps {
  currentUser?: NavbarUser | null;
}

// Crisp Vector Male Avatar Icon
function MaleAvatarIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className || "h-9 w-9"}
    >
      <circle cx="18" cy="18" r="18" fill="#1B3A6B" />
      {/* Head */}
      <circle cx="18" cy="13" r="6" fill="#F8FAFC" />
      {/* Short Hair Style */}
      <path
        d="M12 12C12 9.5 14.5 7 18 7C21.5 7 24 9.5 24 12C24 12.5 23.5 13 22 12C20 10.5 16 10.5 14 12C12.5 13 12 12.5 12 12Z"
        fill="#0D1B3E"
      />
      {/* Shoulders with Collar */}
      <path
        d="M8 29C8 23.5 12.5 21 18 21C23.5 21 28 23.5 28 29"
        fill="#2563EB"
      />
      {/* Shirt Collar / Tie */}
      <path d="M16 21L18 25L20 21" fill="#F8FAFC" />
    </svg>
  );
}

// Crisp Vector Female Avatar Icon
function FemaleAvatarIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className || "h-9 w-9"}
    >
      <circle cx="18" cy="18" r="18" fill="#831843" />
      {/* Long Hair Back */}
      <path
        d="M11 15C11 10 14 6 18 6C22 6 25 10 25 15C25 19 24 23 23 25C21 21 20 18 18 18C16 18 15 21 13 25C12 23 11 19 11 15Z"
        fill="#4A044E"
      />
      {/* Head */}
      <circle cx="18" cy="13.5" r="5.5" fill="#FDF2F8" />
      {/* Hair Bangs */}
      <path
        d="M12.5 12.5C14 9.5 17 8 20 8C23 8 23.5 10 24 12C22 10.5 19 10 17 11C15 12 13 13 12.5 12.5Z"
        fill="#4A044E"
      />
      {/* Shoulders */}
      <path
        d="M9 29C9 24 13 21 18 21C23 21 27 24 27 29"
        fill="#BE185D"
      />
      {/* V-Neck Blouse */}
      <path d="M15.5 21L18 24.5L20.5 21" fill="#FDF2F8" />
    </svg>
  );
}

export function Navbar({ currentUser: initialUser }: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = React.useState(false);
  const [solutionsOpen, setSolutionsOpen] = React.useState(false);
  const [resourcesOpen, setResourcesOpen] = React.useState(false);

  const [mobileSolutionsOpen, setMobileSolutionsOpen] = React.useState(false);
  const [mobileResourcesOpen, setMobileResourcesOpen] = React.useState(false);

  const [scrolled, setScrolled] = React.useState(false);
  const [user, setUser] = React.useState<NavbarUser | null>(initialUser || null);

  const dropdownRef = React.useRef<HTMLDivElement | null>(null);
  const solutionsRef = React.useRef<HTMLDivElement | null>(null);
  const resourcesRef = React.useRef<HTMLDivElement | null>(null);

  // Sync with client-side supabase auth session state
  React.useEffect(() => {
    const supabase = createClient() as any;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event: any, session: any) => {
      if (!session) {
        setUser(null);
      } else if (!user) {
        // If logged in but initialUser was null (client transition)
        const fullName =
          session.user.user_metadata?.full_name ||
          session.user.email?.split("@")[0] ||
          "Workspace Member";
        const role = session.user.user_metadata?.role || "client";
        setUser({
          id: session.user.id,
          email: session.user.email,
          role,
          fullName,
          avatarUrl: session.user.user_metadata?.avatar_url || null,
          gender: session.user.user_metadata?.gender || "male",
        });
      }
    });

    return () => subscription.unsubscribe();
  }, [user]);

  // Handle outside click to close menus
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
      if (solutionsRef.current && !solutionsRef.current.contains(e.target as Node)) {
        setSolutionsOpen(false);
      }
      if (resourcesRef.current && !resourcesRef.current.contains(e.target as Node)) {
        setResourcesOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  React.useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  React.useEffect(() => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
    setSolutionsOpen(false);
    setResourcesOpen(false);
  }, [pathname]);

  const isActive = (path: string) => pathname === path;
  const isClient = user?.role === "client";
  const dashboardHref = isClient ? "/dashboard/client" : "/dashboard/freelancer";

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md transition-all duration-200",
        scrolled
          ? "border-b border-gray-200 shadow-xs"
          : "border-b border-gray-100"
      )}
    >
      <div className="container-weyvora flex h-16 items-center justify-between">
        {/* Brand Logo */}
        <Logo size="md" />

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {/* Solutions Dropdown */}
          <div className="relative" ref={solutionsRef}>
            <button
              type="button"
              onClick={() => {
                setSolutionsOpen(!solutionsOpen);
                setResourcesOpen(false);
              }}
              className={cn(
                "px-3.5 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer",
                solutionsOpen
                  ? "text-[#1B3A6B] bg-blue-50 font-semibold"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/70"
              )}
            >
              <span>Solutions</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-150",
                  solutionsOpen && "rotate-180"
                )}
              />
            </button>

            {solutionsOpen && (
              <div className="absolute left-0 mt-2 w-[540px] bg-white border border-gray-200 rounded-2xl shadow-xl p-5 z-50 grid grid-cols-2 gap-6 animate-in fade-in zoom-in-95 duration-100">
                {/* For Freelancers */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-900 border-b border-gray-100 pb-1.5 flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-[#1B3A6B]" />
                    <span>For Freelancers</span>
                  </div>
                  <div className="space-y-1">
                    <Link
                      href="/browse-projects"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        Discover Opportunities
                      </div>
                      <p className="text-[11px] text-gray-500">Explore open marketplace contracts</p>
                    </Link>
                    <Link
                      href="/categories"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        Browse by Category
                      </div>
                      <p className="text-[11px] text-gray-500">Search by technical domain</p>
                    </Link>
                    <Link
                      href="/browse-projects?type=skills"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        Browse by Skills
                      </div>
                      <p className="text-[11px] text-gray-500">Match your technology stack</p>
                    </Link>
                    <Link
                      href="/browse-projects?type=location"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        Browse by Location
                      </div>
                      <p className="text-[11px] text-gray-500">Global and regional contracts</p>
                    </Link>
                    <Link
                      href="/pricing"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700 flex items-center justify-between">
                        <span>Membership &amp; Bids</span>
                        <span className="text-[10px] bg-green-100 text-green-800 px-1.5 py-0.2 rounded font-bold">20 Launch Bids</span>
                      </div>
                      <p className="text-[11px] text-gray-500">Tier limits &amp; Early Access bonus</p>
                    </Link>
                    <Link
                      href="/how-it-works"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        How WEYVORA Works
                      </div>
                      <p className="text-[11px] text-gray-500">5% flat take-rate &amp; escrow model</p>
                    </Link>
                  </div>
                </div>

                {/* For Businesses */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#1B3A6B] border-b border-gray-100 pb-1.5 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-[#1B3A6B]" />
                    <span>For Businesses</span>
                  </div>
                  <div className="space-y-1">
                    <Link
                      href="/freelancers"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        Hire Freelancers
                      </div>
                      <p className="text-[11px] text-gray-500">Engage pre-evaluated specialists</p>
                    </Link>
                    <Link
                      href="/dashboard/client/projects/new"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        Post a Project
                      </div>
                      <p className="text-[11px] text-gray-500">Zero posting fees, fast verified bids</p>
                    </Link>
                    <Link
                      href="/freelancers"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        Find Talent
                      </div>
                      <p className="text-[11px] text-gray-500">Search top rated engineers</p>
                    </Link>
                    <Link
                      href="/how-it-works"
                      className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700">
                        How Hiring Works
                      </div>
                      <p className="text-[11px] text-gray-500">Milestone vault payment guarantee</p>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Resources Dropdown */}
          <div className="relative" ref={resourcesRef}>
            <button
              type="button"
              onClick={() => {
                setResourcesOpen(!resourcesOpen);
                setSolutionsOpen(false);
              }}
              className={cn(
                "px-3.5 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer",
                resourcesOpen
                  ? "text-[#1B3A6B] bg-blue-50 font-semibold"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/70"
              )}
            >
              <span>Resources</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-150",
                  resourcesOpen && "rotate-180"
                )}
              />
            </button>

            {resourcesOpen && (
              <div className="absolute left-0 mt-2 w-72 bg-white border border-gray-200 rounded-2xl shadow-xl p-4 z-50 space-y-1 animate-in fade-in zoom-in-95 duration-100">
                <Link
                  href="/assessments"
                  className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700 flex items-center gap-2">
                    <Award className="h-3.5 w-3.5 text-[#1B3A6B]" />
                    <span>Skill Evaluations</span>
                  </div>
                  <p className="text-[11px] text-gray-500 pl-5.5">Timed evaluations &amp; credentials</p>
                </Link>
                <Link
                  href="/guidelines"
                  className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Community Guidelines</span>
                  </div>
                  <p className="text-[11px] text-gray-500 pl-5.5">Trust, safety &amp; professional conduct</p>
                </Link>
                <Link
                  href="/terms#anti-circumvention"
                  className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700 flex items-center gap-2">
                    <FileCheck2 className="h-3.5 w-3.5 text-blue-700" />
                    <span>Anti-Circumvention Policy</span>
                  </div>
                  <p className="text-[11px] text-gray-500 pl-5.5">Off-platform policy &amp; protections</p>
                </Link>
                <Link
                  href="/faq"
                  className="group block p-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="text-xs font-bold text-gray-900 group-hover:text-blue-700 flex items-center gap-2">
                    <HelpCircle className="h-3.5 w-3.5 text-amber-700" />
                    <span>Help &amp; FAQ</span>
                  </div>
                  <p className="text-[11px] text-gray-500 pl-5.5">Frequently asked questions</p>
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/pricing"
            className={cn(
              "px-3.5 py-2 text-sm font-medium rounded-lg transition-colors",
              isActive("/pricing")
                ? "text-[#1B3A6B] bg-blue-50 font-semibold"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/70"
            )}
          >
            Pricing
          </Link>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            /* Logged In View: Dashboard Button + Client/Freelancer Avatar */
            <div className="flex items-center gap-3">
              <Link
                href={dashboardHref}
                className="px-4 py-2 text-sm font-semibold text-white rounded-lg transition-all shadow-xs hover:opacity-95 flex items-center gap-1.5"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>

              {/* User Avatar with Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-1.5 p-0.5 rounded-full hover:ring-2 hover:ring-blue-200 transition-all cursor-pointer focus:outline-none"
                  title={`${user.fullName} (${isClient ? "Client" : "Freelancer"})`}
                >
                  {/* Photo if provided, else Male or Female Icon */}
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-9 w-9 rounded-full object-cover border border-gray-300 shadow-xs"
                    />
                  ) : user.gender === "female" ? (
                    <FemaleAvatarIcon className="h-9 w-9 shadow-xs" />
                  ) : (
                    <MaleAvatarIcon className="h-9 w-9 shadow-xs" />
                  )}
                  <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-lg py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="h-10 w-10 rounded-full object-cover border border-gray-200"
                        />
                      ) : user.gender === "female" ? (
                        <FemaleAvatarIcon className="h-10 w-10" />
                      ) : (
                        <MaleAvatarIcon className="h-10 w-10" />
                      )}
                      <div className="truncate">
                        <div className="text-xs font-bold text-gray-900 truncate">
                          {user.fullName}
                        </div>
                        <div className="text-[11px] text-gray-500 truncate">
                          {user.email}
                        </div>
                        <span
                          className={cn(
                            "inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full",
                            isClient
                              ? "bg-blue-100 text-blue-800"
                              : "bg-green-100 text-green-800"
                          )}
                        >
                          {isClient ? "Client Portal" : "Freelancer Pro"}
                        </span>
                      </div>
                    </div>

                    <div className="py-1 text-xs">
                      <Link
                        href={dashboardHref}
                        className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        <span>Go to Workspace</span>
                      </Link>

                      {isClient ? (
                        <Link
                          href="/dashboard/client/projects/new"
                          className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                        >
                          <Briefcase className="h-3.5 w-3.5" />
                          <span>Post a Project</span>
                        </Link>
                      ) : (
                        <>
                          <Link
                            href="/dashboard/freelancer/projects"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Briefcase className="h-3.5 w-3.5" />
                            <span>Browse Projects</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/invitations"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            <span>Client Invitations</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/contracts"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <FileCheck2 className="h-3.5 w-3.5" />
                            <span>My Contracts</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/services"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Layers className="h-3.5 w-3.5" />
                            <span>Services Marketplace</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/calendar"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            <span>Deadlines Calendar</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/saved-projects"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>Saved Projects</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/assessments"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Award className="h-3.5 w-3.5" />
                            <span>Skill Assessments</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/reputation"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Star className="h-3.5 w-3.5" />
                            <span>Reputation & Badges</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/earnings"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <DollarSign className="h-3.5 w-3.5" />
                            <span>Earnings & Invoices</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/support"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span>Help & Safety Support</span>
                          </Link>
                          <Link
                            href="/dashboard/freelancer/settings"
                            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                          >
                            <Settings className="h-3.5 w-3.5" />
                            <span>Account & KYC Settings</span>
                          </Link>
                        </>
                      )}
                    </div>

                    <div className="border-t border-gray-100 pt-1">
                      <form action={signOut}>
                        <button
                          type="submit"
                          className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Logged Out View: Log In & Get Started */
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 text-sm font-semibold text-white rounded-lg transition-all shadow-xs hover:shadow-sm"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          className="lg:hidden p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-100 bg-white px-4 pb-6 pt-3 space-y-2 shadow-lg max-h-[85vh] overflow-y-auto">
          {/* Mobile Solutions Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setMobileSolutionsOpen(!mobileSolutionsOpen)}
              className="w-full flex items-center justify-between px-3 py-2 text-sm font-bold text-gray-900 rounded-lg hover:bg-gray-50"
            >
              <span>Solutions</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-gray-500 transition-transform",
                  mobileSolutionsOpen && "rotate-180"
                )}
              />
            </button>

            {mobileSolutionsOpen && (
              <div className="pl-4 pr-2 py-2 space-y-3 bg-gray-50/60 rounded-xl mt-1 text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-[#1B3A6B] block mb-1 uppercase tracking-wider text-[10px]">
                    For Freelancers
                  </span>
                  <Link
                    href="/browse-projects"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Discover Opportunities
                  </Link>
                  <Link
                    href="/categories"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Browse by Category
                  </Link>
                  <Link
                    href="/browse-projects?type=skills"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Browse by Skills
                  </Link>
                  <Link
                    href="/browse-projects?type=location"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Browse by Location
                  </Link>
                  <Link
                    href="/pricing"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Membership &amp; Bids (20 Free Launch Bids)
                  </Link>
                  <Link
                    href="/how-it-works"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    How WEYVORA Works
                  </Link>
                </div>

                <div className="space-y-1 pt-2 border-t border-gray-200">
                  <span className="font-bold text-[#1B3A6B] block mb-1 uppercase tracking-wider text-[10px]">
                    For Businesses
                  </span>
                  <Link
                    href="/freelancers"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Hire Freelancers
                  </Link>
                  <Link
                    href="/dashboard/client/projects/new"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Post a Project
                  </Link>
                  <Link
                    href="/freelancers"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    Find Talent
                  </Link>
                  <Link
                    href="/how-it-works"
                    className="block py-1.5 text-gray-700 hover:text-blue-700"
                  >
                    How Hiring Works
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Resources Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setMobileResourcesOpen(!mobileResourcesOpen)}
              className="w-full flex items-center justify-between px-3 py-2 text-sm font-bold text-gray-900 rounded-lg hover:bg-gray-50"
            >
              <span>Resources</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-gray-500 transition-transform",
                  mobileResourcesOpen && "rotate-180"
                )}
              />
            </button>

            {mobileResourcesOpen && (
              <div className="pl-4 pr-2 py-2 space-y-1 bg-gray-50/60 rounded-xl mt-1 text-xs">
                <Link
                  href="/assessments"
                  className="block py-1.5 text-gray-700 hover:text-blue-700"
                >
                  Skill Evaluations
                </Link>
                <Link
                  href="/guidelines"
                  className="block py-1.5 text-gray-700 hover:text-blue-700"
                >
                  Community Guidelines
                </Link>
                <Link
                  href="/terms#anti-circumvention"
                  className="block py-1.5 text-gray-700 hover:text-blue-700"
                >
                  Anti-Circumvention Policy
                </Link>
                <Link
                  href="/faq"
                  className="block py-1.5 text-gray-700 hover:text-blue-700"
                >
                  Help &amp; FAQ
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/pricing"
            className="block px-3 py-2 text-sm font-bold text-gray-900 hover:bg-gray-50 rounded-lg"
          >
            Pricing
          </Link>

          <div className="pt-3 border-t border-gray-100 space-y-2 mt-2">
            {user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-10 w-10 rounded-full object-cover border border-gray-200"
                    />
                  ) : user.gender === "female" ? (
                    <FemaleAvatarIcon className="h-10 w-10" />
                  ) : (
                    <MaleAvatarIcon className="h-10 w-10" />
                  )}
                  <div className="truncate">
                    <span className="font-semibold text-xs text-gray-900 block truncate">
                      {user.fullName}
                    </span>
                    <span className="text-[11px] text-gray-500 block truncate">
                      {user.email}
                    </span>
                  </div>
                </div>

                <Link
                  href={dashboardHref}
                  className="block px-3 py-2.5 text-sm font-semibold text-center text-white rounded-lg shadow-xs"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  Go to Dashboard
                </Link>

                <form action={signOut}>
                  <button
                    type="submit"
                    className="w-full text-center py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    Sign Out
                  </button>
                </form>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="block px-3 py-2.5 text-sm font-medium text-center text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="block px-3 py-2.5 text-sm font-semibold text-center text-white rounded-lg shadow-xs"
                  style={{ backgroundColor: "#1B3A6B" }}
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
