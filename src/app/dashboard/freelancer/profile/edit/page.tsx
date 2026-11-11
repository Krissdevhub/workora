import * as React from "react";
import { redirect } from "next/navigation";
import { getFreelancerProfileForEdit } from "@/app/actions/profile";
import { FreelancerProfileEditForm } from "./FreelancerProfileEditForm";

export const metadata = {
  title: "Edit Freelancer Profile | Workora",
  description: "Edit your professional headline, bio, working timezone, skills, and portfolio projects.",
};

export default async function FreelancerProfileEditPage() {
  const profile = await getFreelancerProfileForEdit();

  if (!profile) {
    redirect("/dashboard/freelancer");
  }

  return (
    <div className="py-2">
      <FreelancerProfileEditForm initialData={profile} />
    </div>
  );
}

