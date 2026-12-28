import * as React from "react";
import { getPublicVerifiedFreelancers } from "@/app/actions/projects";
import FreelancersDirectoryView from "./FreelancersDirectoryView";

export const metadata = {
  title: "Find Approved Talent",
  description:
    "Browse admin-approved specialists with real skill test scores on WEYVORA.",
};

export const dynamic = "force-dynamic";

export default async function FreelancersPage() {
  const freelancers = await getPublicVerifiedFreelancers();

  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-white py-16 text-center text-sm text-gray-400">
          Loading freelancers directory...
        </div>
      }
    >
      <FreelancersDirectoryView initialFreelancers={freelancers} />
    </React.Suspense>
  );
}
