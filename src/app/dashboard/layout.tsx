"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import {
  Briefcase,
  FolderGit2,
  PlusCircle,
  MessageSquare,
  CreditCard,
  LogOut,
  Award,
  UserCheck,
  TrendingUp,
  Menu,
  X,
  ExternalLink,
  Bell,
  Bookmark,
  Mail,
  FileCheck2,
  ListTodo,
  Star,
  Activity,
  Receipt,
  Building2,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";

interface NavGroup {
  title?: string;
  items: {
    label: string;
    href: string;
    icon: React.ElementType;
    badge?: number;
  }[];
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [unreadNotifications, setUnreadNotifications] = React.useState(0);

  // Detect role from URL path
  const isClient = pathname?.includes("/client");
  const isFreelancer = pathname?.includes("/freelancer");
  const currentRole = isClient ? "client" : "freelancer";

  // Fetch unread count for notifications
  React.useEffect(() => {
    let isMounted = true;
    async function checkNotifications() {
      try {
        const res = await fetch("/api/notifications/count");
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setUnreadNotifications(data.count || 0);
        }
      } catch {
        // Silent
      }
    }
    checkNotifications();
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const clientNavGroups: NavGroup[] = [
    {
      title: "Workspace",
      items: [
        { label: "Overview", href: "/dashboard/client", icon: TrendingUp },
      ],
    },
    {
      title: "Projects",
      items: [
        { label: "Post a Project", href: "/dashboard/client/projects/new", icon: PlusCircle },
        { label: "My Projects", href: "/dashboard/client/projects", icon: FolderGit2 },
      ],
    },
    {
      title: "Talent",
      items: [
        { label: "Find Talent", href: "/freelancers", icon: UserCheck },
        { label: "Saved Talent", href: "/dashboard/client/saved-talent", icon: Bookmark },
        { label: "Invitations", href: "/dashboard/client/invitations", icon: Mail },
      ],
    },
    {
      title: "Communication",
      items: [
        { label: "Messages", href: "/dashboard/client/messages", icon: MessageSquare },
        {
          label: "Notifications",
          href: "/dashboard/client/notifications",
          icon: Bell,
          badge: unreadNotifications,
        },
      ],
    },
    {
      title: "Work Management",
      items: [
        { label: "Contracts", href: "/dashboard/client/contracts", icon: FileCheck2 },
        { label: "Milestones", href: "/dashboard/client/milestones", icon: ListTodo },
        { label: "Reviews", href: "/dashboard/client/reviews", icon: Star },
        { label: "Activity", href: "/dashboard/client/activity", icon: Activity },
      ],
    },
    {
      title: "Finance",
      items: [
        { label: "Billing & Escrow", href: "/dashboard/client/billing", icon: CreditCard },
        { label: "Invoices", href: "/dashboard/client/billing/invoices", icon: Receipt },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Company Profile", href: "/dashboard/client/profile", icon: Building2 },
        { label: "Settings", href: "/dashboard/client/settings", icon: Settings },
      ],
    },
  ];

  const freelancerNavGroups: NavGroup[] = [
    {
      title: "Workspace",
      items: [
        { label: "Overview", href: "/dashboard/freelancer", icon: TrendingUp },
        { label: "Browse Projects", href: "/dashboard/freelancer/projects", icon: FolderGit2 },
        { label: "My Proposals", href: "/dashboard/freelancer/proposals", icon: Briefcase },
        { label: "Skill Assessments", href: "/dashboard/freelancer/assessments", icon: Award },
        { label: "My Profile", href: "/dashboard/freelancer/profile", icon: UserCheck },
        { label: "Earnings & Ledger", href: "/dashboard/freelancer/earnings", icon: CreditCard },
        { label: "Messages", href: "/dashboard/freelancer/messages", icon: MessageSquare },
      ],
    },
  ];

  const activeNavGroups = isClient ? clientNavGroups : freelancerNavGroups;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row print:min-h-0 print:bg-white print:block">
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-gray-200 print:hidden">
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          {isClient && (
            <Link
              href="/dashboard/client/notifications"
              className="relative p-2 text-gray-500 hover:text-gray-900"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-600" />
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 text-gray-600 hover:text-gray-900 rounded-md"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 flex flex-col justify-between p-4 transition-transform duration-200 md:static md:translate-x-0 overflow-y-auto print:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="space-y-4">
          {/* Brand Logo */}
          <div className="px-1 pt-1">
            <Logo size="md" />
          </div>

          {/* Workspace Role Badge */}
          <div className="px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-between text-xs">
            <div>
              <span className="block text-[10px] uppercase font-semibold text-gray-400">
                Workspace
              </span>
              <span className="font-semibold text-gray-800">
                {isClient ? "Client Portal" : "Freelancer Pro"}
              </span>
            </div>
            <span
              className={cn(
                "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold",
                isClient
                  ? "bg-blue-100 text-blue-800"
                  : "bg-green-100 text-green-800"
              )}
            >
              Active
            </span>
          </div>

          {/* Navigation Groups */}
          <nav className="space-y-4 pt-1">
            {activeNavGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1">
                {group.title && (
                  <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    {group.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href || (item.href !== "/dashboard/client" && item.href !== "/dashboard/freelancer" && pathname?.startsWith(item.href));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          "flex items-center justify-between px-3 py-1.5 text-xs font-medium rounded-lg transition-colors",
                          active
                            ? "bg-blue-50 text-blue-900 font-semibold"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={cn("h-4 w-4 shrink-0", active ? "text-blue-700" : "text-gray-400")} />
                          <span>{item.label}</span>
                        </div>
                        {Boolean(item.badge && item.badge > 0) && (
                          <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-600 text-white">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="pt-4 border-t border-gray-100 space-y-3 mt-6">
          <form action={signOut}>
            <button
              type="submit"
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-h-screen print:min-h-0 print:block">
        {/* Top Header */}
        <header className="hidden md:flex h-14 items-center justify-between px-8 bg-white border-b border-gray-200 print:hidden">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Link href="/" className="hover:text-gray-900">WEYVORA</Link>
            <span>/</span>
            <span className="text-gray-800 font-semibold capitalize">
              {currentRole} Workspace
            </span>
          </div>

          <div className="flex items-center gap-4">
            {isClient && (
              <Link
                href="/dashboard/client/notifications"
                className="relative p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors"
                title="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
                )}
              </Link>
            )}

            {!isClient && (
              <>
                <Link
                  href="/dashboard/freelancer/projects"
                  className="text-xs text-blue-700 font-semibold hover:underline flex items-center gap-1"
                >
                  Browse Projects <ExternalLink className="h-3 w-3" />
                </Link>
                <div className="h-4 w-[1px] bg-gray-200" />
              </>
            )}

            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs font-semibold text-green-700">Online</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto print:p-0 print:m-0 print:max-w-none print:w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
