import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import ClientNotificationsList from "./ClientNotificationsList";

export const metadata: Metadata = {
  title: "Notification Center | Client Portal | WEYVORA",
  description: "Review proposals, milestone submissions, invitations, and contractual alerts.",
};

export default async function ClientNotificationsPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/client/notifications");
  }

  const { data: notifications } = await adminClient
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-gray-200 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Notification Center
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Real-time activity alerts on proposals, milestone approvals, invitations, and contract releases.
          </p>
        </div>
      </div>

      <ClientNotificationsList initialNotifications={notifications || []} />
    </div>
  );
}

