import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { MessagingWorkspace } from "@/components/dashboard/MessagingWorkspace";
import { resolveProposalChatContext } from "@/app/actions/messages";

export const metadata = {
  title: "Client Messages | WEYVORA",
};

interface ClientMessagesPageProps {
  searchParams: Promise<{ proposalId?: string; conversationId?: string }>;
}

export default async function ClientMessagesPage({ searchParams }: ClientMessagesPageProps) {
  const { proposalId, conversationId } = await searchParams;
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

  let resolvedConversationId = conversationId;
  let initialProposalDraft = null;

  if (proposalId) {
    const ctxRes = await resolveProposalChatContext(proposalId);
    if (ctxRes.data) {
      if (ctxRes.data.existingConversationId) {
        resolvedConversationId = ctxRes.data.existingConversationId;
      } else {
        initialProposalDraft = ctxRes.data;
      }
    }
  }

  return (
    <MessagingWorkspace
      role="client"
      initialConversationId={resolvedConversationId}
      initialProposalDraft={initialProposalDraft}
    />
  );
}

