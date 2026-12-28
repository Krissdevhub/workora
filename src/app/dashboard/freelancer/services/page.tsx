import { Metadata } from "next";
import { getFreelancerServices } from "@/app/actions/freelancer";
import ServicesView from "./ServicesView";

export const metadata: Metadata = {
  title: "Services Marketplace | WEYVORA",
  description: "Offer pre-packaged deliverables with tiered pricing that clients can buy directly.",
};

export default async function FreelancerServicesPage() {
  const { services = [] } = await getFreelancerServices();

  return <ServicesView initialServices={services || []} />;
}

