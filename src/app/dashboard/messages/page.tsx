import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export default async function MessagesRoutingPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Detect authenticated user's actual role from Supabase users table
  const { data: userRecord } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const role = userRecord?.role || "client";

  if (role === "freelancer") {
    redirect("/dashboard/freelancer/messages");
  } else {
    redirect("/dashboard/client/messages");
  }
}
