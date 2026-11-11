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
  let { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (!userProfile) {
    const { data: created } = await adminClient
      .from("users")
      .insert({
        id: user.id,
        email: user.email,
        role: "freelancer",
        onboarding_completed: false,
        profile_status: "incomplete",
      })
      .select("role, onboarding_completed")
      .single();
    userProfile = created;
  } else if (!userProfile.role) {
    await adminClient
      .from("users")
      .update({ role: "freelancer" })
      .eq("id", user.id);
  } else if (userProfile.role === "client") {
    // Prevent clients from accessing freelancer-only routes
    redirect("/dashboard/client");
  }

  // Enforce onboarding gating: incomplete users must finish onboarding
  if (!userProfile?.onboarding_completed) {
    redirect("/onboarding/freelancer");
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
