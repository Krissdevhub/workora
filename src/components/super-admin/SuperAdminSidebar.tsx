"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  ShieldAlert,
  FolderGit2,
  FileCheck2,
  CreditCard,
  Star,
  Scale,
  BadgeCheck,
  Bell,
  Settings,
  UserCheck,
  History,
  Layers,
  ChevronRight,
  ChevronLeft,
  Shield,
  Radio,
  ExternalLink,
} from "lucide-react";
import { AdminSession, NavItem, NavGroup } from "@/lib/admin/types";

interface SuperAdminSidebarProps {
  session: AdminSession;
}

export function SuperAdminSidebar({ session }: SuperAdminSidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const navigationGroups: NavGroup[] = [
    {
      label: "Command",
      items: [
        {
          name: "Command Center",
          href: "/super-admin",
          icon: LayoutDashboard,
          exact: true,
        },
      ],
    },
    {
      label: "People & Access",
      items: [
        {
          name: "Clients",
          href: "/super-admin/clients",
          icon: Users,
        },
        {
          name: "Freelancers",
          href: "/super-admin/freelancers",
          icon: Briefcase,
        },
        {
          name: "Account Controls",
          href: "/super-admin/accounts",
          icon: ShieldAlert,
        },
      ],
    },
    {
      label: "Marketplace Operations",
      items: [
        {
          name: "Projects",
          href: "/super-admin/projects",
          icon: FolderGit2,
        },
        {
          name: "Contracts",
          href: "/super-admin/contracts",
          icon: FileCheck2,
        },
        {
          name: "Milestones",
          href: "/super-admin/milestones",
          icon: Layers,
        },
      ],
    },
    {
      label: "Finance & Escrow",
      items: [
        {
          name: "Financial Hub",
          href: "/super-admin/finance",
          icon: CreditCard,
        },
      ],
    },
    {
      label: "Trust & Safety",
      items: [
        {
          name: "Reviews & Reputation",
          href: "/super-admin/reviews",
          icon: Star,
        },
        {
          name: "Disputes & Mediation",
          href: "/super-admin/disputes",
          icon: Scale,
        },
        {
          name: "Verifications",
          href: "/super-admin/verifications",
          icon: BadgeCheck,
        },
      ],
    },
    {
      label: "Governance & System",
      items: [
        {
          name: "Broadcast Center",
          href: "/super-admin/notifications",
          icon: Bell,
        },
        {
          name: "Platform Settings",
          href: "/super-admin/settings",
          icon: Settings,
        },
        {
          name: "Admins & RBAC",
          href: "/super-admin/admins",
          icon: UserCheck,
        },
        {
          name: "Audit Trail",
          href: "/super-admin/audit-logs",
          icon: History,
        },
      ],
    },
  ];

  const isActive = (href: string, exact: boolean = false) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <aside
      className={`transition-all duration-200 bg-[#0A0E1A] border-r border-[#1E293B] flex flex-col flex-shrink-0 min-h-screen text-slate-300 select-none ${
        collapsed ? "w-18" : "w-64"
      }`}
    >
      {/* Top Branding */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#1E293B]">
        <Link href="/super-admin" className="flex items-center gap-2.5 overflow-hidden">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm tracking-tighter shadow-md shadow-blue-600/30 flex-shrink-0">
            W
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-white tracking-tight text-sm leading-none flex items-center gap-1.5">
                Workora
                <span className="text-[10px] font-mono font-medium px-1.5 py-0.2 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded">
                  OPS
                </span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider mt-1 uppercase">
                Super Admin
              </span>
            </div>
          )}
        </Link>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="h-7 w-7 rounded-md hover:bg-slate-800/80 text-slate-400 hover:text-slate-200 flex items-center justify-center transition-colors"
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
        {navigationGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2.5 text-[10px] font-mono font-semibold tracking-wider text-slate-400 uppercase mb-1.5">
                {group.label}
              </div>
            )}
            <nav className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.name : undefined}
                    className={`group relative flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-all ${
                      active
                        ? "bg-blue-600/15 text-white border border-blue-500/30"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-blue-500 rounded-r" />
                    )}
                    <Icon
                      className={`h-4 w-4 flex-shrink-0 transition-colors ${
                        active ? "text-blue-400" : "text-slate-400 group-hover:text-slate-300"
                      }`}
                    />
                    {!collapsed && (
                      <span className="truncate flex-1 tracking-tight">{item.name}</span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Administrator Status Card at Bottom */}
      <div className="p-3 border-t border-[#1E293B] bg-[#070B14]">
        <div className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}>
          <div className="h-7 w-7 rounded-md bg-blue-600/20 border border-blue-500/30 text-blue-400 font-mono font-bold text-xs flex items-center justify-center flex-shrink-0">
            {session.email[0]?.toUpperCase() || "A"}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-medium text-slate-200 truncate">{session.email}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[9px] font-mono font-bold text-blue-400 bg-blue-500/10 px-1 py-0.2 rounded border border-blue-500/20">
                  {session.role}
                </span>
                <span className="flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  LIVE
                </span>
              </div>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <Link
              href="/dashboard"
              className="hover:text-slate-200 transition-colors flex items-center gap-1"
            >
              <span>User Portal</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <span className="font-mono text-[10px] text-slate-400">v2.4-PROD</span>
          </div>
        )}
      </div>
    </aside>
  );
}
