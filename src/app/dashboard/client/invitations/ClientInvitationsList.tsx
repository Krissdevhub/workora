"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Mail,
  Send,
  MessageSquare,
  XCircle,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertCircle,
  FolderGit2,
  UserCheck,
} from "lucide-react";
import { cancelClientInvitation } from "@/app/actions/client";

interface ClientInvitationsListProps {
  initialInvitations: any[];
}

export default function ClientInvitationsList({
  initialInvitations,
}: ClientInvitationsListProps) {
  const [invitations, setInvitations] = React.useState(initialInvitations);
  const [filter, setFilter] = React.useState<"all" | "pending" | "accepted" | "declined" | "cancelled">("all");
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    return invitations.filter((inv) => {
      if (filter === "all") return true;
      return inv.status?.toLowerCase() === filter;
    });
  }, [invitations, filter]);

  async function handleCancel(invId: string) {
    setCancellingId(invId);
    setErrorMsg(null);
    try {
      await cancelClientInvitation(invId);
      setInvitations((prev) =>
        prev.map((item) => (item.id === invId ? { ...item, status: "cancelled" } : item))
      );
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to cancel invitation.");
    } finally {
      setCancellingId(null);
    }
  }

  function getStatusBadge(status?: string) {
    const s = (status || "pending").toLowerCase();
    if (s === "accepted") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-emerald-100 text-emerald-800">
          <CheckCircle2 className="h-3 w-3" /> Accepted
        </span>
      );
    }
    if (s === "declined") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-red-100 text-red-800">
          <XCircle className="h-3 w-3" /> Declined
        </span>
      );
    }
    if (s === "cancelled") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-gray-100 text-gray-600">
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-amber-100 text-amber-800">
        <Clock className="h-3 w-3" /> Pending Review
      </span>
    );
  }

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-3 bg-red-50 text-red-800 border border-red-200 rounded-lg text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-wrap items-center gap-1.5">
        {(["all", "pending", "accepted", "declined", "cancelled"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
              filter === tab ? "bg-[#1B3A6B] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center space-y-4 shadow-xs">
          <div className="h-12 w-12 rounded-full bg-blue-50 border border-blue-100 text-[#1B3A6B] mx-auto flex items-center justify-center">
            <Mail className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-gray-900">No invitations found</h3>
          <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto">
            Invite vetted freelancers directly to your open projects from Find Talent, and track their acceptance status here.
          </p>
          <div className="pt-2">
            <Link
              href="/freelancers"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              <UserCheck className="h-4 w-4" />
              <span>Find &amp; Invite Talent</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inv) => {
            const fl = inv.freelancer || {};
            const pr = inv.project || {};
            const sentDate = new Date(inv.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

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
                key={inv.id}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs hover:border-gray-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1B3A6B] font-bold text-base shrink-0 overflow-hidden relative">
                    {fl.avatar_url ? (
                      <Image src={fl.avatar_url} alt={fl.full_name} fill className="object-cover" sizes="48px" />
                    ) : (
                      <span>{initials}</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-gray-900">{fl.full_name || "Specialist"}</h4>
                      {getStatusBadge(inv.status)}
                    </div>
                    <p className="text-xs text-gray-600 font-medium">
                      Invited to:{" "}
                      <Link
                        href={`/dashboard/client/projects/${inv.project_id}`}
                        className="text-blue-700 hover:underline font-semibold"
                      >
                        {pr.title || "Target Project"}
                      </Link>
                    </p>
                    {inv.message && (
                      <p className="text-xs text-gray-500 italic bg-gray-50 px-2.5 py-1 rounded border border-gray-150 inline-block mt-1">
                        &quot;{inv.message}&quot;
                      </p>
                    )}
                    <p className="text-[11px] text-gray-400">
                      Dispatched on {sentDate} • {fl.country || "Global"}
                    </p>
                  </div>
                </div>

                {/* Right Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <Link
                    href="/dashboard/client/messages"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-gray-500" />
                    <span>Message</span>
                  </Link>

                  {inv.status === "pending" && (
                    <button
                      type="button"
                      disabled={cancellingId === inv.id}
                      onClick={() => handleCancel(inv.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{cancellingId === inv.id ? "Cancelling..." : "Cancel Invitation"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

