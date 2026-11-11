import { Metadata } from "next";
import { getFreelancerInvitations } from "@/app/actions/freelancer";
import InvitationsView from "./InvitationsView";

export const metadata: Metadata = {
  title: "Client Invitations | Workora",
  description: "View and respond to direct client interview and hiring invitations on Workora.",
};

export default async function FreelancerInvitationsPage() {
  const { invitations = [] } = await getFreelancerInvitations();

  return <InvitationsView initialInvitations={invitations || []} />;
}

