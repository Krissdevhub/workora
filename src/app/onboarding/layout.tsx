import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export default async function OnboardingLayout({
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
    redirect("/login?redirectTo=/onboarding");
  }

  // Check if user already completed onboarding using adminClient to avoid RLS recursion
  const { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed, profile_status, is_active")
    .eq("id", user.id)
    .maybeSingle();

  // If onboarding is already submitted, enforce review status / workspace routing
  if (userProfile?.onboarding_completed) {
    if (userProfile.role === "admin") {
      redirect("/super-admin");
    }
    if (userProfile.profile_status !== "active" || userProfile.is_active === false) {
      redirect("/pending-review");
    }
    if (userProfile.role === "client") {
      redirect("/dashboard/client");
    } else {
      redirect("/dashboard/freelancer");
    }
  }

  return <>{children}</>;
}
