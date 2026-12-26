import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { parseHiringMetadata, calculateClientProfileCompletion } from "@/lib/client-utils";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";

export default async function ClientDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/dashboard/client");
  }

  // Fetch user record using adminClient to avoid RLS recursion
  const { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed, profile_status, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!userProfile || !userProfile.role) {
    redirect("/onboarding");
  }

  if (userProfile.role !== "client" && userProfile.role !== "admin") {
    // Prevent freelancers from accessing client-only routes
    redirect("/dashboard/freelancer");
  }

  if (!userProfile.onboarding_completed && userProfile.role !== "admin") {
    // Enforce mandatory onboarding without skip authority
    redirect("/onboarding/client");
  }

  if (
    userProfile.role !== "admin" &&
    (userProfile.profile_status !== "active" || userProfile.is_active === false)
  ) {
    // Account awaits Super Admin approval or is restricted
    redirect("/pending-review");
  }

  // Ensure client profile row exists and load hiring metadata for global preferences
  let { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id, hiring_requirements")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile) {
    const initialName =
      user.user_metadata?.full_name || user.email?.split("@")[0] || "Client";
    const initialScore = calculateClientProfileCompletion({ full_name: initialName }).score;

    const { data: createdProfile } = await adminClient
      .from("client_profiles")
      .insert({
        user_id: user.id,
        full_name: initialName,
        profile_completion: initialScore,
      })
      .select("id, hiring_requirements")
      .single();
    clientProfile = createdProfile;
  }

  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const preferredCurrency = hiringMeta.currency_preference || "USD";

  return (
    <CurrencyProvider initialCurrency={preferredCurrency}>
      {children}
    </CurrencyProvider>
  );
}
