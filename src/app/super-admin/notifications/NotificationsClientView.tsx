"use client";

import { useState } from "react";
import { Bell, Send, CheckCircle, AlertTriangle, Users, Briefcase } from "lucide-react";
import { sendAdminBroadcastNotification } from "@/app/actions/super-admin";

export function NotificationsClientView() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState<"all" | "clients" | "freelancers">("all");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !message) {
      setErrorMsg("Please provide both title and announcement body.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await sendAdminBroadcastNotification({
        title,
        message,
        target,
        type: "system",
      });

      setSuccessMsg(`Broadcast sent successfully to ${res.count} recipient accounts.`);
      setTitle("");
      setMessage("");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to dispatch broadcast");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
            Broadcast Communications
          </span>
        </div>
        <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <Bell className="h-6 w-6 text-blue-400" />
          Platform Broadcast Notification Center
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Dispatch platform announcements, operational advisories, maintenance alerts, and security updates directly into user notification inboxes.
        </p>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800 text-xs font-medium text-rose-300 flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Broadcast Form */}
      <form onSubmit={handleSubmit} className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 space-y-5">
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-mono text-[10px]">
            Target Audience Selection
          </label>
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setTarget("all")}
              className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                target === "all"
                  ? "bg-blue-600/10 border-blue-500 text-blue-400"
                  : "bg-[#070B14] border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <Users className="h-4 w-4" />
              <span>All Users</span>
            </button>

            <button
              type="button"
              onClick={() => setTarget("clients")}
              className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                target === "clients"
                  ? "bg-blue-600/10 border-blue-500 text-blue-400"
                  : "bg-[#070B14] border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Clients Only</span>
            </button>

            <button
              type="button"
              onClick={() => setTarget("freelancers")}
              className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                target === "freelancers"
                  ? "bg-blue-600/10 border-blue-500 text-blue-400"
                  : "bg-[#070B14] border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>Freelancers Only</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-mono text-[10px]">
            Announcement Subject / Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Scheduled Infrastructure Maintenance Window or Platform Policy Update"
            className="w-full px-3.5 py-2.5 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-mono text-[10px]">
            Notification Body / Content
          </label>
          <textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Compose the full announcement text visible in notifications..."
            className="w-full p-3 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            required
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors flex items-center gap-2"
          >
            <Send className="h-3.5 w-3.5" />
            {isSubmitting ? "Broadcasting..." : "Dispatch Notification"}
          </button>
        </div>
      </form>
    </div>
  );
}
