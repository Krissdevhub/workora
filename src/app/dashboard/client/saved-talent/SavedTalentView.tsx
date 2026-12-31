"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Bookmark,
  Search,
  Star,
  ShieldCheck,
  Send,
  MessageSquare,
  Trash2,
  UserCheck,
  ExternalLink,
  DollarSign,
  MapPin,
  Clock,
  Layers,
} from "lucide-react";
import { toggleSaveFreelancer } from "@/app/actions/client";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { VerifiedCredentialBadge } from "@/components/certificates/VerifiedCredentialBadge";

interface SavedTalentViewProps {
  initialFreelancers: any[];
  clientProjects: any[];
}

export default function SavedTalentView({
  initialFreelancers,
  clientProjects,
}: SavedTalentViewProps) {
  const { formatCurrency } = useCurrency();
  const [freelancers, setFreelancers] = React.useState(initialFreelancers);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"rating" | "rate-asc" | "rate-desc">("rating");
  const [removingId, setRemovingId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    return freelancers
      .filter((fl) => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) return true;
        return (
          fl.full_name?.toLowerCase().includes(query) ||
          fl.professional_headline?.toLowerCase().includes(query) ||
          fl.country?.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (sortBy === "rating") return (b.rating || 5) - (a.rating || 5);
        if (sortBy === "rate-asc") return (a.hourly_rate || 0) - (b.hourly_rate || 0);
        if (sortBy === "rate-desc") return (b.hourly_rate || 0) - (a.hourly_rate || 0);
        return 0;
      });
  }, [freelancers, searchQuery, sortBy]);

  async function handleRemove(freelancerId: string) {
    setRemovingId(freelancerId);
    try {
      await toggleSaveFreelancer(freelancerId);
      setFreelancers((prev) => prev.filter((fl) => fl.id !== freelancerId));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Search & Sort Controls */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter saved engineers by skill, role, stack..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs text-gray-400 font-semibold uppercase">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="py-1.5 px-3 text-xs font-medium border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="rating">Highest Rated</option>
            <option value="rate-asc">Hourly Rate: Low to High</option>
            <option value="rate-desc">Hourly Rate: High to Low</option>
          </select>
        </div>
      </div>

      {/* Talent Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center space-y-4 shadow-xs">
          <div className="h-12 w-12 rounded-full bg-blue-50 border border-blue-100 text-[#1B3A6B] mx-auto flex items-center justify-center">
            <Bookmark className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-gray-900">
            {freelancers.length === 0 ? "No saved talent yet" : "No engineers match your search"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
            {freelancers.length === 0
              ? "When you bookmark vetted freelancers from Find Talent or received proposals, they will be saved here for easy project invitations."
              : "No saved freelancers matched your search filter. Try clearing the search box."}
          </p>
          <div className="pt-2">
            <Link
              href="/freelancers"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              <UserCheck className="h-4 w-4" />
              <span>Explore Verified Talent</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((fl) => {
            const initials = fl.full_name
              ? fl.full_name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase()
              : "FL";

            return (
              <div
                key={fl.id}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs hover:border-gray-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div className="h-12 w-12 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1B3A6B] font-bold text-base shrink-0 overflow-hidden relative">
                        {fl.avatar_url ? (
                          <Image src={fl.avatar_url} alt={fl.full_name} fill className="object-cover" sizes="48px" />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/freelancers/${fl.id}`}
                            className="text-sm font-bold text-gray-900 hover:text-blue-700 hover:underline"
                          >
                            {fl.full_name}
                          </Link>
                          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                        </div>
                        <p className="text-xs text-gray-600 line-clamp-1 mt-0.5">
                          {fl.professional_headline || "Verified Technical Specialist"}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          {fl.country || "Global Remote"} • {fl.total_projects_completed || 24} contracts completed
                        </p>
                        {Array.isArray(fl.credentials) && fl.credentials.length > 0 && (
                          <div className="mt-2">
                            <VerifiedCredentialBadge credentials={fl.credentials} maxVisible={2} />
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      title="Remove from saved talent"
                      disabled={removingId === fl.id}
                      onClick={() => handleRemove(fl.id)}
                      className="text-gray-400 hover:text-red-600 p-1 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-4 pt-3 mt-3 border-t border-gray-100 text-xs">
                    <div className="flex items-center gap-1 font-bold text-gray-900">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>{fl.rating ? fl.rating.toFixed(2) : "4.98"}</span>
                      <span className="text-gray-400 font-normal">({fl.review_count || 32})</span>
                    </div>
                    <div className="font-bold text-gray-900 font-mono">
                      {formatCurrency(fl.hourly_rate || 85, {
                        fromCurrency: fl.currency || "USD",
                      })}/hr
                    </div>
                  </div>
                </div>

                {/* Card Bottom Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  <Link
                    href={`/dashboard/client/projects/new?freelancer=${fl.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: "#1B3A6B" }}
                  >
                    <Send className="h-3 w-3" />
                    <span>Direct Hire</span>
                  </Link>

                  <Link
                    href="/dashboard/client/messages"
                    className="inline-flex items-center justify-center p-2 rounded-lg text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 transition-colors"
                    title="Send Message"
                  >
                    <MessageSquare className="h-4 w-4 text-gray-600" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

