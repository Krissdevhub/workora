"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Trash2,
  ExternalLink,
  Briefcase,
  FileCheck2,
  Mail,
  MessageSquare,
  Award,
  Clock,
  Filter,
} from "lucide-react";
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "@/app/actions/client";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  action_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export default function ClientNotificationsList({
  initialNotifications,
}: {
  initialNotifications: NotificationItem[];
}) {
  const [notifications, setNotifications] = React.useState<NotificationItem[]>(initialNotifications);
  const [filter, setFilter] = React.useState<"all" | "unread" | "proposals" | "contracts" | "milestones">("all");
  const [loadingAction, setLoadingAction] = React.useState<string | null>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const filteredNotifications = React.useMemo(() => {
    return notifications.filter((item) => {
      if (filter === "unread") return !item.is_read;
      if (filter === "proposals") return item.type.includes("proposal");
      if (filter === "contracts") return item.type.includes("contract") || item.type.includes("invitation");
      if (filter === "milestones") return item.type.includes("milestone");
      return true;
    });
  }, [notifications, filter]);

  async function handleMarkRead(id: string) {
    setLoadingAction(`read-${id}`);
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleMarkAllRead() {
    setLoadingAction("mark-all");
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleDelete(id: string) {
    setLoadingAction(`del-${id}`);
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } finally {
      setLoadingAction(null);
    }
  }

  function getNotificationIcon(type: string) {
    if (type.includes("proposal")) return <Briefcase className="h-4 w-4 text-blue-600" />;
    if (type.includes("milestone")) return <FileCheck2 className="h-4 w-4 text-emerald-600" />;
    if (type.includes("invitation")) return <Mail className="h-4 w-4 text-purple-600" />;
    if (type.includes("message")) return <MessageSquare className="h-4 w-4 text-blue-600" />;
    return <Award className="h-4 w-4 text-amber-600" />;
  }

  function timeAgo(dateString: string) {
    const diff = Date.now() - new Date(dateString).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  return (
    <div className="space-y-4">
      {/* Top Controls: Filter Pills & Mark All */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === "all" ? "bg-[#1B3A6B] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === "unread" ? "bg-[#1B3A6B] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilter("proposals")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === "proposals" ? "bg-[#1B3A6B] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Proposals
          </button>
          <button
            onClick={() => setFilter("milestones")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === "milestones" ? "bg-[#1B3A6B] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Milestones
          </button>
          <button
            onClick={() => setFilter("contracts")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === "contracts" ? "bg-[#1B3A6B] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Contracts &amp; Invites
          </button>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={loadingAction === "mark-all"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline cursor-pointer disabled:opacity-50 shrink-0 self-end sm:self-auto"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center space-y-3 shadow-xs">
          <div className="h-12 w-12 rounded-full bg-gray-100 text-gray-400 mx-auto flex items-center justify-center">
            <Bell className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-gray-900">No notifications found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            You are completely caught up! New proposals, contract progress, and milestone releases will notify you here.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100 shadow-xs overflow-hidden">
          {filteredNotifications.map((item) => (
            <div
              key={item.id}
              className={`p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                !item.is_read ? "bg-blue-50/40" : "hover:bg-gray-50/70"
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="h-9 w-9 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                  {getNotificationIcon(item.type)}
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-gray-900 truncate">
                      {item.title}
                    </h4>
                    {!item.is_read && (
                      <span className="inline-block h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {item.message}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-gray-400 pt-1">
                    <Clock className="h-3 w-3" />
                    <span>{timeAgo(item.created_at)}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {item.action_url && (
                  <Link
                    href={item.action_url}
                    onClick={() => {
                      if (!item.is_read) handleMarkRead(item.id);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: "#1B3A6B" }}
                  >
                    <span>View</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                )}

                {!item.is_read && (
                  <button
                    type="button"
                    title="Mark as read"
                    disabled={loadingAction === `read-${item.id}`}
                    onClick={() => handleMarkRead(item.id)}
                    className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  title="Delete notification"
                  disabled={loadingAction === `del-${item.id}`}
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

