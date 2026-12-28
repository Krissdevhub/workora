import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { MessagingWorkspace } from "@/components/dashboard/MessagingWorkspace";

export const metadata = {
  title: "Specialist Messages | Workora",
};

interface FreelancerMessagesPageProps {
  searchParams: Promise<{ conversationId?: string }>;
}

export default async function FreelancerMessagesPage({ searchParams }: FreelancerMessagesPageProps) {
  const { conversationId } = await searchParams;
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Verify freelancer role
  const { data: userRecord } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (userRecord?.role === "client") {
    redirect("/dashboard/client/messages");
  }

  return <MessagingWorkspace role="freelancer" initialConversationId={conversationId} />;
}

