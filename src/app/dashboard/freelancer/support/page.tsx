import { Metadata } from "next";
import { getFreelancerSupportTickets } from "@/app/actions/freelancer";
import SupportView from "./SupportView";

export const metadata: Metadata = {
  title: "Support & Safety | WEYVORA",
  description: "Get assistance from WEYVORA mediation specialists or report safety issues.",
};

export default async function FreelancerSupportPage() {
  const { tickets = [] } = await getFreelancerSupportTickets();

  return <SupportView initialTickets={tickets || []} />;
}

