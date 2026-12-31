"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  Terminal,
  ExternalLink,
  Code2,
  Lock,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function HeroDeveloperWidget() {
  const [activeTab, setActiveTab] = React.useState<"candidate" | "contract">("candidate");

  return (
    <div className="relative w-full max-w-lg mx-auto lg:max-w-none">
      {/* Subtle ambient blur behind */}
      <div className="absolute -top-6 -left-6 w-72 h-72 bg-blue-100/60 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute -bottom-6 -right-6 w-72 h-72 bg-slate-200/50 rounded-full blur-3xl -z-10 pointer-events-none" />

      {/* Main IDE Card */}
      <div className="developer-card rounded-2xl overflow-hidden animate-float">
        {/* Window Chrome Header */}
        <div className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex items-center justify-between select-none">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#EF4444]/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-[#F59E0B]/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-[#10B981]/80 inline-block" />
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("candidate")}
              className={cn(
                "px-3 py-1 rounded-md font-mono text-[11px] transition-colors flex items-center gap-1.5 cursor-pointer",
                activeTab === "candidate"
                  ? "bg-white text-gray-900 font-semibold shadow-2xs border border-gray-200"
                  : "text-gray-500 hover:text-gray-900"
              )}
            >
              <Code2 className="h-3 w-3 text-blue-600" />
              <span>verified-engineer.ts</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("contract")}
              className={cn(
                "px-3 py-1 rounded-md font-mono text-[11px] transition-colors flex items-center gap-1.5 cursor-pointer",
                activeTab === "contract"
                  ? "bg-white text-gray-900 font-semibold shadow-2xs border border-gray-200"
                  : "text-gray-500 hover:text-gray-900"
              )}
            >
              <Terminal className="h-3 w-3 text-green-600" />
              <span className="hidden sm:inline">contract-milestone.json</span>
              <span className="sm:hidden">milestone.json</span>
            </button>
          </div>

          <div className="flex items-center gap-1 text-[11px] font-mono text-gray-500">
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[10px] uppercase tracking-wider">
              Example
            </span>
          </div>
        </div>

        {/* Tab 1: Candidate Verification Card */}
        {activeTab === "candidate" ? (
          <div className="p-6 space-y-4">
            {/* Engineer Identity */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className="h-12 w-12 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-xs shrink-0"
                  style={{
                    background: "linear-gradient(135deg, #0D1B3E 0%, #1B3A6B 50%, #2563EB 100%)",
                  }}
                >
                  MV
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-gray-900 text-sm">Marcus Vance</h3>
                    <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-semibold">
                      Example
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">
                    Staff Next.js & TypeScript Architect
                  </p>
                  <p className="text-[11px] text-gray-400">Berlin, Germany • $85/hr</p>
                </div>
              </div>

              {/* Assessment Score Badge */}
              <div className="text-right shrink-0">
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-50 border border-green-200 text-green-800 text-xs font-bold">
                  <Award className="h-3.5 w-3.5 text-green-600" />
                  <span>96% Score</span>
                </div>
                <span className="block text-[10px] text-gray-500 mt-0.5">Skill test passed</span>
              </div>
            </div>

            {/* Code Block / Proof */}
            <div className="rounded-xl bg-[#0F172A] text-slate-200 p-4 font-mono text-[11px] leading-relaxed overflow-x-auto shadow-inner">
              <div className="text-slate-400">// Example Skill Assessment Record</div>
              <div>
                <span className="text-[#38BDF8]">const</span> candidate = &#123;
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">status:</span>{" "}
                <span className="text-[#34D399]">&quot;Skill test passed (Example)&quot;</span>,
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">proctoredScore:</span>{" "}
                <span className="text-[#FBBF24]">96</span>,
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">skills:</span> [
                <span className="text-[#38BDF8]">&quot;Next.js 15&quot;</span>,{" "}
                <span className="text-[#38BDF8]">&quot;TypeScript&quot;</span>,{" "}
                <span className="text-[#38BDF8]">&quot;PostgreSQL&quot;</span>],
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">earlyAccessFee:</span>{" "}
                <span className="text-[#34D399]">&quot;$0 (Fees announced before launch)&quot;</span>
              </div>
              <div>&#125;;</div>
            </div>

            {/* Early Access Note */}
            <div className="flex items-center justify-between pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 text-blue-700" />
                <span>Example Profile • Free early access</span>
              </div>

              <Link
                href="/assessments"
                className="text-xs text-blue-700 font-semibold hover:underline inline-flex items-center gap-1"
              >
                Explore Tests <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        ) : (
          /* Tab 2: Milestone Example Card */
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-700">Example Contract Milestone View</span>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-semibold text-[10px] uppercase">
                Example • Free Early Access
              </span>
            </div>
            <div className="rounded-xl bg-[#0F172A] text-slate-200 p-4 font-mono text-[11px] leading-relaxed overflow-x-auto shadow-inner">
              <div className="text-slate-400">// Example Milestone Record</div>
              <div>&#123;</div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">&quot;contractId&quot;:</span>{" "}
                <span className="text-[#38BDF8]">&quot;EXAMPLE-001&quot;</span>,
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">&quot;scope&quot;:</span>{" "}
                <span className="text-[#34D399]">&quot;Phase 1 Architecture Delivery&quot;</span>,
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">&quot;matching&quot;:</span>{" "}
                <span className="text-[#34D399]">&quot;WEYVORA Team Assisted&quot;</span>,
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">&quot;payment&quot;:</span>{" "}
                <span className="text-[#38BDF8]">&quot;Direct to freelancer outside WEYVORA&quot;</span>,
              </div>
              <div className="pl-4">
                <span className="text-[#94A3B8]">&quot;approvalCondition&quot;:</span>{" "}
                <span className="text-[#38BDF8]">&quot;Client deliverable sign-off&quot;</span>
              </div>
              <div>&#125;</div>
            </div>

            <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span className="text-gray-700 font-medium">Early Access Fee</span>
              </div>
              <span className="font-semibold text-emerald-700">Free</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

