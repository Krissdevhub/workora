import { Metadata } from "next";
import { getFreelancerCalendarEvents } from "@/app/actions/freelancer";
import CalendarView from "./CalendarView";

export const metadata: Metadata = {
  title: "Workload Calendar & Deadlines | Workora",
  description: "Track all milestone due dates, deliverable submissions, and client review timelines.",
};

export default async function FreelancerCalendarPage() {
  const { events = [] } = await getFreelancerCalendarEvents();

  return <CalendarView events={events || []} />;
}

