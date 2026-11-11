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
  let { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (!userProfile) {
    // Auto-create user in users table as client
    const { data: created } = await adminClient
      .from("users")
      .insert({
        id: user.id,
        email: user.email,
        role: "client",
        onboarding_completed: true,
        profile_status: "active",
      })
      .select("role, onboarding_completed")
      .single();
    userProfile = created;
  } else if (!userProfile.role) {
    // If role was not chosen yet, set to client
    await adminClient
      .from("users")
      .update({ role: "client", onboarding_completed: true })
      .eq("id", user.id);
  } else if (userProfile.role !== "client" && userProfile.role !== "admin") {
    // Prevent freelancers from accessing client-only routes
    redirect("/dashboard/freelancer");
  } else if (!userProfile.onboarding_completed) {
    // User is accessing client dashboard directly, auto-complete onboarding
    await adminClient
      .from("users")
      .update({ onboarding_completed: true, profile_status: "active" })
      .eq("id", user.id);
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
