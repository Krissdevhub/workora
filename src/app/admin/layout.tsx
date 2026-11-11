"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldAlert,
  Users,
  FolderGit2,
  AlertTriangle,
  CreditCard,
  ChevronLeft,
  Layers,
  Lock,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const adminNav = [
    { label: "Overview", href: "/admin", icon: Layers },
    { label: "Assessment Proctoring", href: "/admin/integrity", icon: ShieldAlert },
    { label: "Project & Sample Manager", href: "/admin/projects", icon: FolderGit2 },
    { label: "Contact Masking Logs", href: "/admin/contact-logs", icon: Lock },
    { label: "Bid Allowances & Ledger", href: "/admin/bids", icon: Zap },
    { label: "User Management", href: "/admin/users", icon: Users },
    { label: "Dispute Mediation", href: "/admin/disputes", icon: AlertTriangle },
    { label: "Finances & Ledger", href: "/admin/finances", icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full md:w-60 bg-[#0D1B3E] text-white flex flex-col justify-between p-4 shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="h-8 w-8 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight block leading-tight">
                Workora Admin
              </span>
              <span className="text-[10px] text-gray-400 font-medium">
                Operations Console
              </span>
            </div>
          </div>

          <nav className="space-y-0.5">
            {adminNav.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors",
                    active
                      ? "bg-white/10 text-white font-semibold"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white px-2 py-1.5 transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Exit to Workspace
          </Link>
        </div>
      </aside>

      {/* Admin Workspace Content */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
