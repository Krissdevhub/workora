"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Bell,
  CheckCheck,
  Check,
  Clock,
  ExternalLink,
  MessageSquare,
  Award,
  DollarSign,
  FileText,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "@/app/actions/freelancer";

interface NotificationsViewProps {
  initialNotifications: any[];
}

export function NotificationsView({
  initialNotifications,
}: NotificationsViewProps) {
  const router = useRouter();
  const [notifications, setNotifications] = React.useState(initialNotifications);
  const [loadingAll, setLoadingAll] = React.useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  async function handleMarkAll() {
    setLoadingAll(true);
    try {
      const res = await markAllNotificationsAsRead();
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read.");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to mark all as read.");
    } finally {
      setLoadingAll(false);
    }
  }

  async function handleItemClick(notif: any) {
    if (!notif.is_read) {
      await markNotificationAsRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
    }
    if (notif.action_url) {
      router.push(notif.action_url);
    }
  }

  function getNotificationIcon(type: string) {
    switch (type) {
      case "work_submitted":
      case "milestone_approved":
        return <DollarSign className="h-4 w-4 text-green-700" />;
      case "dispute_raised":
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case "message_received":
        return <MessageSquare className="h-4 w-4 text-blue-700" />;
      case "assessment_passed":
        return <Award className="h-4 w-4 text-purple-700" />;
      default:
        return <FileText className="h-4 w-4 text-gray-700" />;
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1915]">
              Notifications &amp; Activity Feed
            </h1>
            {unreadCount > 0 && (
              <Badge variant="blue" size="md">
                {unreadCount} Unread
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#7A7670] mt-1">
            Real-time milestone releases, proposal decisions, and mediation alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMarkAll}
            disabled={loadingAll}
          >
            {loadingAll ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5 mr-1.5" />
            )}
            Mark All as Read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1B3A6B]">
            <Bell className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[#1A1915]">
            No notifications yet
          </h2>
          <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
            You&apos;re completely up to date. Important project updates and client messages will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif: any) => {
            const dateStr = new Date(notif.created_at || Date.now()).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={notif.id}
                onClick={() => handleItemClick(notif)}
                className={`card p-4 transition-all cursor-pointer flex items-start gap-3.5 border ${
                  notif.is_read
                    ? "bg-white border-[#E5E3DC] hover:bg-[#F8F7F4]"
                    : "bg-[#EEF2F8]/50 border-blue-200 hover:bg-[#EEF2F8]"
                }`}
              >
                <div className="h-8 w-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 shadow-2xs">
                  {getNotificationIcon(notif.type)}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-gray-900">
                      {notif.title}
                    </span>
                    <span className="text-[11px] text-gray-400 shrink-0">
                      {dateStr}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 leading-relaxed">
                    {notif.message}
                  </p>

                  {notif.action_url && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 pt-1">
                      View Details <ExternalLink className="h-3 w-3" />
                    </span>
                  )}
                </div>

                {!notif.is_read && (
                  <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0 mt-1.5" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

