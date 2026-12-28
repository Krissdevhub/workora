import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getFreelancerNotificationPreferences } from "@/app/actions/freelancer";
import FreelancerSettingsForm from "./FreelancerSettingsForm";

export const metadata: Metadata = {
  title: "Account Settings & Security | WEYVORA Freelancer",
  description: "Manage personal credentials, currency preferences, identity verification, and security.",
};

export const dynamic = "force-dynamic";

export default async function FreelancerSettingsPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/freelancer/settings");
  }

  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const notifPrefs = await getFreelancerNotificationPreferences();

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Account Settings &amp; Security
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Configure personal credentials, identity KYC verification, display currency, notification rules, and authentication security.
        </p>
      </div>

      <FreelancerSettingsForm
        email={user.email || ""}
        fullName={flProfile?.full_name || ""}
        country={flProfile?.country || ""}
        timezone={flProfile?.timezone || "UTC"}
        currencyPreference={flProfile?.preferred_currency || "USD"}
        hourlyRate={Number(flProfile?.hourly_rate || 50)}
        identityStatus={flProfile?.identity_verification_status || "unverified"}
        initialNotificationPreferences={notifPrefs}
      />
    </div>
  );
}
