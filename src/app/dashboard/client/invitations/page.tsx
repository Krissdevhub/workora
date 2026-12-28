import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import ClientInvitationsList from "./ClientInvitationsList";

export const metadata: Metadata = {
  title: "Freelancer Invitations | Client Portal | WEYVORA",
  description: "Track outgoing project invitations, direct hire requests, and specialist responses.",
};

export default async function ClientInvitationsPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/client/invitations");
  }

  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile) {
    redirect("/dashboard/client");
  }

  const { data: invitations } = await adminClient
    .from("invitations")
    .select(`
      id,
      project_id,
      client_id,
      freelancer_id,
      message,
      status,
      responded_at,
      created_at,
      project:projects(id, title, budget_min, budget_max, currency),
      freelancer:freelancer_profiles(id, full_name, professional_headline, hourly_rate, avatar_url, country)
    `)
    .eq("client_id", clientProfile.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Sent Freelancer Invitations
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Monitor direct engagement invitations, candidate response states, and project interview availability.
        </p>
      </div>

      <ClientInvitationsList initialInvitations={invitations || []} />
    </div>
  );
}

