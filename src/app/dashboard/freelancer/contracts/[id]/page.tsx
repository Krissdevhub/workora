import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getFreelancerContractDetail } from "@/app/actions/freelancer";
import { FreelancerContractView } from "./FreelancerContractView";

export const metadata: Metadata = {
  title: "Contract Details & Work Delivery | Workora",
  description: "View contract terms, milestones, and submit project deliverables.",
};

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function FreelancerContractDetailPage({ params }: Props) {
  const { id } = await params;

  const { data: contract, error } = await getFreelancerContractDetail(id);

  if (error || !contract) {
    notFound();
  }

  return <FreelancerContractView contract={contract} />;
}

