"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar as CalendarIcon, Clock, CheckCircle2, AlertCircle, ArrowRight, DollarSign, Briefcase, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { type CalendarEvent } from "@/app/actions/freelancer";

interface CalendarViewProps {
  events: CalendarEvent[];
}

export default function CalendarView({ events }: CalendarViewProps) {
  const [filter, setFilter] = useState<"all" | "upcoming" | "completed">("all");

  const now = new Date();

  const filteredEvents = events.filter((ev) => {
    if (filter === "all") return true;
    if (filter === "completed") return ev.status === "approved";
    if (filter === "upcoming") return ev.status !== "approved";
    return true;
  });

  const handleExportICS = () => {
    if (events.length === 0) return;
    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Workora//Milestones Calendar//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];
    events.forEach((ev) => {
      const d = new Date(ev.dueDate);
      const dtStr = d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
      icsLines.push(
        "BEGIN:VEVENT",
        `UID:${ev.id}@workora.dev`,
        `DTSTAMP:${dtStr}`,
        `DTSTART:${dtStr}`,
        `SUMMARY:Milestone Deadline: ${ev.title}`,
        `DESCRIPTION:Contract: ${ev.contractTitle} | Amount: $${ev.amount} | Status: ${ev.status}`,
        `STATUS:${ev.status === "approved" ? "COMPLETED" : "CONFIRMED"}`,
        "END:VEVENT"
      );
    });
    icsLines.push("END:VCALENDAR");
    const blob = new Blob([icsLines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `workora_milestones_${new Date().toISOString().slice(0, 10)}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1915]">Milestones Calendar & Deadlines</h1>
          <p className="text-sm text-[#7A7670]">
            Track all active contract deliverable dates, milestone submissions, and client review timelines.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {events.length > 0 && (
            <button
              type="button"
              onClick={handleExportICS}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B3A6B] bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export .ics Feed
            </button>
          )}

          {/* Filter Pills */}
          <div className="flex bg-[#F8F7F4] p-1 rounded-xl border border-[#E5E3DC]">
            {(["all", "upcoming", "completed"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                  filter === tab
                    ? "bg-white text-[#1A1915] shadow-xs"
                    : "text-[#7A7670] hover:text-[#1A1915]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Events Timeline */}
      {filteredEvents.length === 0 ? (
        <div className="card p-12 text-center bg-white border border-[#E5E3DC] space-y-4">
          <div className="h-12 w-12 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto">
            <CalendarIcon className="h-6 w-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-[#1A1915]">No milestone deadlines found</h3>
            <p className="text-xs text-[#7A7670]">
              Active contracts with milestones and due dates will automatically populate your delivery calendar here.
            </p>
          </div>
          <Link href="/browse-projects">
            <Button variant="secondary" size="sm">
              Explore Active Marketplace Projects
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((ev) => {
            const dueDate = new Date(ev.dueDate);
            const isPastDue = dueDate < now && ev.status !== "approved";
            const daysRemaining = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

            return (
              <div
                key={ev.id}
                className="card p-5 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B]/30 transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`h-12 w-12 rounded-xl flex flex-col items-center justify-center shrink-0 border ${
                      ev.status === "approved"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : isPastDue
                        ? "bg-amber-50 border-amber-200 text-amber-800"
                        : "bg-blue-50 border-blue-200 text-[#1B3A6B]"
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold">
                      {dueDate.toLocaleString("default", { month: "short" })}
                    </span>
                    <span className="text-base font-extrabold leading-tight">
                      {dueDate.getDate()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#1A1915]">
                        {ev.title}
                      </span>
                      <Badge
                        variant={
                          ev.status === "approved"
                            ? "green"
                            : isPastDue
                            ? "outline"
                            : "blue"
                        }
                        size="sm"
                      >
                        {ev.status === "approved"
                          ? "Approved & Paid"
                          : isPastDue
                          ? "Overdue"
                          : `${daysRemaining} days left`}
                      </Badge>
                    </div>

                    <p className="text-xs text-[#7A7670] flex items-center gap-2">
                      <Briefcase className="h-3.5 w-3.5" />
                      Contract: {ev.contractTitle}
                      <span>•</span>
                      <span className="text-emerald-700 font-semibold">
                        ${ev.amount.toFixed(2)} {ev.currency}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-3">
                  <Link href={`/dashboard/freelancer/contracts/${ev.contractId}`}>
                    <Button variant="secondary" size="sm">
                      View Contract Deliverable <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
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

