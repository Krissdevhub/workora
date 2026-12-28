import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { parseHiringMetadata } from "@/lib/client-utils";
import ClientSettingsForm from "./ClientSettingsForm";

export const metadata: Metadata = {
  title: "Account Settings & Security | Client Portal | WEYVORA",
  description: "Manage client security settings, authentication, credentials, email, and preferences.",
};

export default async function ClientSettingsPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/client/settings");
  }

  const { data: profile } = await adminClient
    .from("client_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const metadata = parseHiringMetadata(profile?.hiring_requirements);

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Account Settings &amp; Security
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Configure personal preferences, authentication credentials, security sessions, and account policies.
        </p>
      </div>

      <ClientSettingsForm
        email={user.email || ""}
        fullName={profile?.full_name || ""}
        timezone={profile?.timezone || "Asia/Kolkata (GMT+5:30)"}
        meta={metadata}
      />
    </div>
  );
}
