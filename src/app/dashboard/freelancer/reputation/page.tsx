import { Metadata } from "next";
import { getFreelancerReputationData } from "@/app/actions/freelancer";
import ReputationView from "./ReputationView";

export const metadata: Metadata = {
  title: "Reputation & Career Growth | Workora",
  description: "View verified client reviews, on-time delivery rates, and unlocked achievements on Workora.",
};

export default async function FreelancerReputationPage() {
  const data = await getFreelancerReputationData();

  return (
    <ReputationView
      reviews={data?.reviews || []}
      achievements={data?.achievements || []}
      stats={data?.stats || { rating: 5.0, reviewCount: 0, completedProjects: 0, onTimeDeliveryRate: 100, repeatClientRate: 0 }}
    />
  );
}

