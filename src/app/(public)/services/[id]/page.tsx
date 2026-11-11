import { notFound } from "next/navigation";
import { getPublicServiceById } from "@/app/actions/freelancer";
import { getFreelancerPublicCredentials } from "@/app/actions/assessments";
import ServiceDetailView from "./ServiceDetailView";

interface ServiceDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
  const { id } = await params;
  const res = await getPublicServiceById(id);

  if (res.error || !res.service) {
    notFound();
  }

  const freelancerUserId =
    res.service.freelancer?.user_id ||
    res.service.freelancer?.id ||
    (res.service as any).freelancer_id;

  const credentials = freelancerUserId
    ? await getFreelancerPublicCredentials(freelancerUserId)
    : [];

  return (
    <ServiceDetailView
      service={res.service}
      credentials={Array.isArray(credentials) ? credentials : []}
    />
  );
}

