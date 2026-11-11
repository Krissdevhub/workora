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
    .select("role, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  // If profile is already complete, never show onboarding again!
  if (userProfile?.onboarding_completed) {
    if (userProfile.role === "client") {
      redirect("/dashboard/client");
    } else if (userProfile.role === "admin") {
      redirect("/admin");
    } else {
      redirect("/dashboard/freelancer");
    }
  }

  return <>{children}</>;
}
