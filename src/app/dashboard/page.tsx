import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export default async function DashboardRootDispatcher() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check role & approval status in database using adminClient to avoid RLS recursion
  const { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed, profile_status, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!userProfile?.role) {
    redirect("/onboarding");
  }

  if (userProfile.role === "admin") {
    redirect("/super-admin");
  }

  if (!userProfile.onboarding_completed) {
    redirect(userProfile.role === "client" ? "/onboarding/client" : "/onboarding/freelancer");
  }

  if (userProfile.profile_status !== "active" || userProfile.is_active === false) {
    redirect("/pending-review");
  }

  if (userProfile.role === "client") {
    redirect("/dashboard/client");
  }

  // Default to freelancer
  redirect("/dashboard/freelancer");
}
