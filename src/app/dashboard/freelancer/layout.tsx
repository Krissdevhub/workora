import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { calculateFreelancerProfileCompletion } from "@/lib/freelancer-utils";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";

export default async function FreelancerDashboardLayout({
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
    redirect("/login?redirectTo=/dashboard/freelancer");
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

  if (userProfile.role === "client") {
    // Prevent clients from accessing freelancer-only routes
    redirect("/dashboard/client");
  }

  // Enforce onboarding gating: incomplete users must finish onboarding
  if (!userProfile.onboarding_completed && userProfile.role !== "admin") {
    redirect("/onboarding/freelancer");
  }

  // Enforce Super Admin approval gating before opening dashboard
  if (
    userProfile.role !== "admin" &&
    (userProfile.profile_status !== "active" || userProfile.is_active === false)
  ) {
    redirect("/pending-review");
  }

  // Ensure freelancer profile row exists
  let { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!flProfile) {
    const initialName =
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Freelancer";

    const initialScore = calculateFreelancerProfileCompletion({
      full_name: initialName,
    }).score;

    const { data: createdProfile } = await adminClient
      .from("freelancer_profiles")
      .insert({
        user_id: user.id,
        full_name: initialName,
        profile_completion: initialScore,
      })
      .select()
      .single();

    flProfile = createdProfile;
  }

  return (
    <CurrencyProvider initialCurrency={flProfile?.preferred_currency || "USD"}>
      {children}
    </CurrencyProvider>
  );
}
