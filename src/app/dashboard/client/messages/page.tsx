import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { MessagingWorkspace } from "@/components/dashboard/MessagingWorkspace";

export const metadata = {
  title: "Client Messages | Workora",
};

export default async function ClientMessagesPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Verify client role
  const { data: userRecord } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (userRecord?.role === "freelancer") {
    redirect("/dashboard/freelancer/messages");
  }

  return <MessagingWorkspace role="client" />;
}

