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

  // Check role in database using adminClient to avoid RLS recursion
  const { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (!userProfile?.role) {
    redirect("/onboarding");
  }

  if (userProfile.role === "client") {
    redirect("/dashboard/client");
  }

  if (userProfile.role === "admin") {
    redirect("/admin");
  }

  // Default to freelancer
  redirect("/dashboard/freelancer");
}
