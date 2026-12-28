"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Shield, AlertTriangle, LogOut, ChevronRight, Database, Bell } from "lucide-react";
import { AdminSession } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/client";

interface SuperAdminHeaderProps {
  session: AdminSession;
  paymentsLive?: boolean;
}

export function SuperAdminHeader({ session, paymentsLive = false }: SuperAdminHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  // Generate clickable breadcrumb items from pathname
  const rawSegments = pathname.split("/").filter(Boolean);
  const breadcrumbs = rawSegments.map((seg, idx) => {
    const href = "/" + rawSegments.slice(0, idx + 1).join("/");
    const label =
      seg === "super-admin"
        ? "Command Center"
        : seg.length > 20 && seg.includes("-")
        ? `${seg.slice(0, 8)}...`
        : seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
    return { href, label };
  });

  return (
    <header className="h-14 border-b border-[#1E293B] bg-[#0A0E1A]/90 backdrop-blur-md px-5 flex items-center justify-between sticky top-0 z-30 select-none">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs min-w-0">
        <Link
          href="/super-admin"
          className="font-mono text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1.5 shrink-0"
        >
          <span className="font-semibold text-slate-200">WEYVORA</span>
          <span className="text-slate-400">/</span>
        </Link>
        {breadcrumbs.map((bc, idx) => (
          <div key={bc.href} className="flex items-center gap-1.5 min-w-0">
            {idx === breadcrumbs.length - 1 ? (
              <span className="font-semibold text-slate-100 font-sans truncate">
                {bc.label}
              </span>
            ) : (
              <Link
                href={bc.href}
                className="text-slate-400 hover:text-slate-200 font-sans transition-colors truncate"
              >
                {bc.label}
              </Link>
            )}
            {idx < breadcrumbs.length - 1 && (
              <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            )}
          </div>
        ))}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Supabase Connection State */}
        <Link
          href="/super-admin/audit-logs"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F172A] border border-[#1E293B] hover:border-slate-700 text-[11px] text-slate-300 font-mono transition-colors"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Supabase Live</span>
        </Link>

        {/* Real Payment Mode Indicator */}
        <Link
          href="/super-admin/finance"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium border transition-colors ${
            paymentsLive
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/15"
              : "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/15"
          }`}
        >
          <AlertTriangle className="h-3 w-3" />
          <span>{paymentsLive ? "PAYMENTS LIVE" : "MANUAL / TEST MODE"}</span>
        </Link>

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
