"use client";

import { Star, Award, ShieldCheck, CheckCircle2, Lock, TrendingUp, Users, ThumbsUp, Briefcase } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ReputationViewProps {
  reviews: any[];
  achievements: any[];
  stats: {
    rating: number;
    reviewCount: number;
    completedProjects: number;
    onTimeDeliveryRate: number;
    repeatClientRate: number;
  };
}

export default function ReputationView({ reviews, achievements, stats }: ReputationViewProps) {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#1A1915]">Reputation & Career Growth</h1>
        <p className="text-sm text-[#7A7670]">
          Workora reputation is computed strictly from authentic completed contracts, client reviews, and verified assessments.
        </p>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Rating */}
        <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-1">
          <span className="text-xs font-semibold text-[#7A7670] uppercase">Client Rating</span>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-[#1A1915]">{stats.rating.toFixed(1)}</span>
            <div className="flex text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < Math.round(stats.rating) ? "fill-current" : "text-gray-300"
                  }`}
                />
              ))}
            </div>
          </div>
          <span className="text-[11px] text-gray-500 block">Based on {stats.reviewCount} client reviews</span>
        </div>

        {/* On-Time Delivery */}
        <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-1">
          <span className="text-xs font-semibold text-[#7A7670] uppercase">On-Time Delivery</span>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-emerald-800">{stats.onTimeDeliveryRate}%</span>
            <TrendingUp className="h-5 w-5 text-emerald-700" />
          </div>
          <span className="text-[11px] text-gray-500 block">Milestones delivered before deadline</span>
        </div>

        {/* Completed Projects */}
        <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-1">
          <span className="text-xs font-semibold text-[#7A7670] uppercase">Completed Projects</span>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-[#1B3A6B]">{stats.completedProjects}</span>
            <Briefcase className="h-5 w-5 text-[#1B3A6B]" />
          </div>
          <span className="text-[11px] text-gray-500 block">Successfully settled contracts</span>
        </div>

        {/* Repeat Clients */}
        <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-1">
          <span className="text-xs font-semibold text-[#7A7670] uppercase">Repeat Clients</span>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-indigo-900">{stats.repeatClientRate}%</span>
            <Users className="h-5 w-5 text-indigo-700" />
          </div>
          <span className="text-[11px] text-gray-500 block">Clients who rehire for multiple jobs</span>
        </div>
      </div>

      {/* Gamified Achievements Showcase */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#1A1915]">Platform Achievements & Skill Badges</h2>
          <p className="text-xs text-[#7A7670]">
            Unlocked badges represent proven platform milestones and timed skill evaluations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`card p-4 rounded-xl border transition-all ${
                ach.isEarned
                  ? "bg-white border-[#1B3A6B]/30 shadow-xs ring-1 ring-[#1B3A6B]/20"
                  : "bg-gray-50/70 border-gray-200 opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-lg ${
                    ach.isEarned
                      ? "bg-blue-50 text-[#1B3A6B]"
                      : "bg-gray-200 text-gray-400"
                  }`}
                >
                  <Award className="h-5 w-5" />
                </div>
                {ach.isEarned ? (
                  <Badge variant="green" size="sm">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Unlocked
                  </Badge>
                ) : (
                  <Badge variant="outline" size="sm">
                    <Lock className="h-3 w-3 mr-1" /> Locked
                  </Badge>
                )}
              </div>

              <div className="pt-3 space-y-1">
                <span className="font-bold text-sm text-[#1A1915] block">
                  {ach.name}
                </span>
                <p className="text-xs text-[#7A7670] leading-relaxed">
                  {ach.description}
                </p>
                {ach.earnedAt && (
                  <span className="text-[10px] text-emerald-700 font-semibold block pt-1">
                    Earned {new Date(ach.earnedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Client Reviews & Testimonials */}
      <div className="space-y-4 pt-4 border-t border-[#E5E3DC]">
        <div>
          <h2 className="text-lg font-bold text-[#1A1915]">Client Feedback & Reviews ({reviews.length})</h2>
          <p className="text-xs text-[#7A7670]">
            Direct feedback left by enterprise clients upon approving contract deliverables.
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="card p-8 text-center bg-white border border-[#E5E3DC] space-y-2">
            <p className="text-xs text-gray-500 italic">
              No client reviews submitted yet. When clients complete contracts and rate your work, their testimonials will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? "fill-current" : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-xs text-[#1A1915]">{rev.title || "Outstanding Work"}</span>
                  </div>
                  <span className="text-[11px] text-[#7A7670]">
                    {new Date(rev.created_at).toLocaleDateString()}
                  </span>
                </div>

                <p className="text-xs text-[#4A4740] leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>

                {rev.contract?.title && (
                  <div className="text-[11px] text-gray-500 pt-1 border-t border-gray-100 flex items-center gap-1.5">
                    <Briefcase className="h-3 w-3" />
                    <span>Contract: {rev.contract.title}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

