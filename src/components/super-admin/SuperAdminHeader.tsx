"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Shield, AlertTriangle, LogOut, ChevronRight, Database, Bell } from "lucide-react";
import { AdminSession } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/client";

interface SuperAdminHeaderProps {
  session: AdminSession;
}

export function SuperAdminHeader({ session }: SuperAdminHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  // Generate breadcrumb items from pathname
  const segments = pathname
    .split("/")
    .filter(Boolean)
    .map((seg) => {
      if (seg === "super-admin") return "Command Center";
      return seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
    });

  return (
    <header className="h-14 border-b border-[#1E293B] bg-[#0A0E1A]/90 backdrop-blur-md px-5 flex items-center justify-between sticky top-0 z-30 select-none">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs">
        <Link
          href="/super-admin"
          className="font-mono text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1.5"
        >
          <span className="font-semibold text-slate-200">Workora</span>
          <span className="text-slate-400">/</span>
        </Link>
        {segments.map((seg, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <span
              className={
                idx === segments.length - 1
                  ? "font-semibold text-slate-100 font-sans"
                  : "text-slate-400 font-sans"
              }
            >
              {seg}
            </span>
            {idx < segments.length - 1 && <ChevronRight className="h-3 w-3 text-slate-400" />}
          </div>
        ))}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Supabase Connection State */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F172A] border border-[#1E293B] text-[11px] text-slate-300 font-mono">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>PostgreSQL Active</span>
        </div>

        {/* Sandbox Indicator */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] font-mono font-medium">
          <AlertTriangle className="h-3 w-3 text-amber-400" />
          <span>SANDBOX RAILS</span>
        </div>

        {/* Role Badge */}
        <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[11px] font-mono font-semibold">
          <Shield className="h-3 w-3 text-blue-400" />
          <span>{session.role}</span>
        </div>

        {/* Sign Out */}
        <button
          onClick={handleSignOut}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-[#1E293B] hover:border-rose-500/30 transition-colors"
          title="Sign out of Admin Session"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
