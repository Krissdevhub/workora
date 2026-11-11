import { Metadata } from "next";
import { getFreelancerNotifications } from "@/app/actions/freelancer";
import { NotificationsView } from "./NotificationsView";

export const metadata: Metadata = {
  title: "Notifications & Activity | Workora",
  description: "View real-time alerts, proposal updates, and milestone releases.",
};

export const dynamic = "force-dynamic";

export default async function FreelancerNotificationsPage() {
  const { data: notifications = [] } = await getFreelancerNotifications();

  return <NotificationsView initialNotifications={notifications || []} />;
}

