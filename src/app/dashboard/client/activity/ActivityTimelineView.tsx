"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  FolderGit2,
  Briefcase,
  FileCheck2,
  ListTodo,
  DollarSign,
  Star,
  Search,
  Filter,
  ArrowRight,
  Clock,
  ExternalLink,
} from "lucide-react";

export interface ActivityEvent {
  id: string;
  category: "project" | "proposal" | "contract" | "milestone" | "payment" | "review";
  title: string;
  description: string;
  timestamp: string;
  actionUrl?: string;
  actionLabel?: string;
  metadata?: Record<string, any>;
}

interface ActivityTimelineViewProps {
  events: ActivityEvent[];
}

export default function ActivityTimelineView({
  events,
}: ActivityTimelineViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEvents = events.filter((ev) => {
    const matchesCategory =
      selectedCategory === "all" || ev.category === selectedCategory;
    const matchesSearch =
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getEventIcon = (category: string) => {
    switch (category) {
      case "project":
        return <FolderGit2 className="w-4 h-4 text-blue-600" />;
      case "proposal":
        return <Briefcase className="w-4 h-4 text-purple-600" />;
      case "contract":
        return <FileCheck2 className="w-4 h-4 text-indigo-600" />;
      case "milestone":
        return <ListTodo className="w-4 h-4 text-emerald-600" />;
      case "payment":
        return <DollarSign className="w-4 h-4 text-emerald-600" />;
      case "review":
        return <Star className="w-4 h-4 text-amber-500 fill-amber-500" />;
      default:
        return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getEventBadge = (category: string) => {
    switch (category) {
      case "project":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "proposal":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "contract":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "milestone":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "payment":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "review":
        return "bg-amber-50 text-amber-700 border-amber-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search activity records..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <span className="text-xs font-medium text-gray-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {[
            { key: "all", label: "All" },
            { key: "project", label: "Projects" },
            { key: "proposal", label: "Proposals" },
            { key: "contract", label: "Contracts" },
            { key: "milestone", label: "Milestones" },
            { key: "payment", label: "Payments" },
            { key: "review", label: "Reviews" },
          ].map((cat) => (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat.key
                  ? "bg-[#1B3A6B] text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto mb-4">
            <Activity className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No activity matches your filter
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            All project postings, received proposals, contract signatures, milestone approvals, and payments are automatically recorded here.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200">
          {filteredEvents.map((ev) => (
            <div key={ev.id} className="relative group">
              {/* Dot Icon */}
              <div className="absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center shadow-sm group-hover:border-[#1B3A6B] transition-colors">
                {getEventIcon(ev.category)}
              </div>

              {/* Event Card */}
              <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:border-gray-300 transition-all space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getEventBadge(
                        ev.category
                      )}`}
                    >
                      {ev.category}
                    </span>
                    <h4 className="text-sm font-bold text-gray-900">
                      {ev.title}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{new Date(ev.timestamp).toLocaleString()}</span>
                  </div>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  {ev.description}
                </p>

                {ev.actionUrl && (
                  <div className="pt-2 flex justify-end">
                    <Link
                      href={ev.actionUrl}
                      className="text-xs font-semibold text-[#1B3A6B] hover:underline inline-flex items-center gap-1"
                    >
                      {ev.actionLabel || "View Details"}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

