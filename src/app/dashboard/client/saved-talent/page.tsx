import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { parseHiringMetadata } from "@/lib/client-utils";
import { getBulkFreelancerCredentials } from "@/app/actions/assessments";
import SavedTalentView from "./SavedTalentView";

export const metadata: Metadata = {
  title: "Saved Talent Bookmarks | Client Portal | WEYVORA",
  description: "Manage bookmarked engineers, compare rates, and dispatch direct project invitations.",
};

export default async function SavedTalentPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/client/saved-talent");
  }

  const { data: profile } = await adminClient
    .from("client_profiles")
    .select("id, hiring_requirements")
    .eq("user_id", user.id)
    .maybeSingle();

  const meta = parseHiringMetadata(profile?.hiring_requirements);
  const savedIds: string[] = meta.saved_freelancer_ids || [];

  let savedFreelancers: any[] = [];
  if (savedIds.length > 0) {
    const { data: freelancers } = await adminClient
      .from("freelancer_profiles")
      .select("id, user_id, full_name, professional_headline, hourly_rate, rating, review_count, country, avatar_url, identity_verification_status, total_projects_completed")
      .in("id", savedIds);

    const userIds = (freelancers || []).map((f: any) => f.user_id).filter(Boolean);
    const credentialsMap = await getBulkFreelancerCredentials(userIds);

    savedFreelancers = (freelancers || []).map((fl: any) => ({
      ...fl,
      credentials: credentialsMap[fl.user_id] || [],
    }));
  }

  // Fetch client projects for invitation modal
  const { data: clientProjects } = await adminClient
    .from("projects")
    .select("id, title, status")
    .eq("client_id", profile?.id)
    .in("status", ["published", "receiving_proposals"]);

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Saved Talent Bookmarks
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Pre-vetted engineering specialists saved for future roadmap deliverables and direct contract invitations.
        </p>
      </div>

      <SavedTalentView
        initialFreelancers={savedFreelancers}
        clientProjects={clientProjects || []}
      />
    </div>
  );
}
