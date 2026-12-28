"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { maskContactInformation } from "@/lib/privacy/contactMasker";

export interface ProposalChatDraft {
  proposalId: string;
  projectId: string;
  projectTitle: string;
  bidAmount: number;
  currency: string;
  projectType: string | null;
  recipientUserId: string;
  recipientName: string;
  recipientSubtitle: string;
  recipientAvatarUrl: string | null;
  recipientInitials: string;
  existingConversationId: string | null;
}

function buildInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((n: string) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "WK"
  );
}

export async function getCurrentUserRole() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { role: null, user: null };
  }

  const { data: userRecord } = await adminClient
    .from("users")
    .select("id, email, role, full_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return {
    role: (userRecord?.role as "client" | "freelancer") || "client",
    user: {
      id: user.id,
      email: user.email,
      fullName: userRecord?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0],
      avatarUrl: userRecord?.avatar_url || null,
      role: userRecord?.role || "client",
    },
  };
}

export async function getConversations() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required", data: [] };
  }

  // 1. Fetch caller role and conversations strictly where the authenticated user is participant_1 or participant_2
  const { data: callerUser } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  const callerRole = callerUser?.role || "client";

  const { data: convRows, error: convErr } = await adminClient
    .from("conversations")
    .select(`
      id,
      project_id,
      contract_id,
      participant_1,
      participant_2,
      last_message_at,
      last_message_preview,
      unread_count_1,
      unread_count_2,
      created_at
    `)
    .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)
    .order("last_message_at", { ascending: false });

  if (convErr) {
    console.error("Error fetching conversations:", convErr);
    return { error: convErr.message, data: [] };
  }

  if (!convRows || convRows.length === 0) {
    return { error: null, data: [] };
  }

  // Freelancers may only access conversations where the client has already sent at least one message.
  let clientInitiatedConvIds: Set<string> | null = null;
  if (callerRole === "freelancer") {
    const convIds = convRows.map((c: any) => c.id);
    const { data: incomingMsgs } = await adminClient
      .from("messages")
      .select("conversation_id")
      .in("conversation_id", convIds)
      .neq("sender_id", user.id);

    clientInitiatedConvIds = new Set(
      (incomingMsgs || []).map((m: any) => m.conversation_id)
    );
  }

  // 2. Resolve other participant details for each conversation
  const conversations = [];

  for (const conv of convRows) {
    if (clientInitiatedConvIds && !clientInitiatedConvIds.has(conv.id)) {
      continue;
    }

    const isP1 = conv.participant_1 === user.id;
    const otherUserId = isP1 ? conv.participant_2 : conv.participant_1;
    const unreadCount = isP1 ? conv.unread_count_1 : conv.unread_count_2;

    // Fetch other user record
    const { data: otherUser } = await adminClient
      .from("users")
      .select("id, email, role, full_name, avatar_url")
      .eq("id", otherUserId)
      .maybeSingle();

    let displayName = otherUser?.full_name || otherUser?.email?.split("@")[0] || "Specialist";
    let subtitle = "";
    let avatarUrl = otherUser?.avatar_url || null;
    let resolvedRole = otherUser?.role || "user";

    // Try fetching freelancer profile
    const { data: fp } = await adminClient
      .from("freelancer_profiles")
      .select("full_name, professional_headline, avatar_url")
      .eq("user_id", otherUserId)
      .maybeSingle();

    if (fp) {
      resolvedRole = "freelancer";
      if (fp.full_name) displayName = fp.full_name;
      subtitle = fp.professional_headline || "Verified Specialist";
      if (fp.avatar_url) avatarUrl = fp.avatar_url;
    } else {
      // Try fetching client profile
      const { data: cp } = await adminClient
        .from("client_profiles")
        .select("full_name, company_name, avatar_url")
        .eq("user_id", otherUserId)
        .maybeSingle();
      if (cp) {
        resolvedRole = "client";
        if (cp.company_name) displayName = cp.company_name;
        else if (cp.full_name) displayName = cp.full_name;
        subtitle = cp.company_name ? "Hiring Organization" : "Client Workspace";
        if (cp.avatar_url) avatarUrl = cp.avatar_url;
      }
    }

    // Fetch project title if project_id exists
    let projectTitle = "";
    if (conv.project_id) {
      const { data: proj } = await adminClient
        .from("projects")
        .select("title")
        .eq("id", conv.project_id)
        .maybeSingle();
      if (proj?.title) projectTitle = proj.title;
    }

    // Format initials
    const initials = displayName
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    // Format relative timestamp
    let formattedTime = "";
    if (conv.last_message_at) {
      const d = new Date(conv.last_message_at);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 0) {
        formattedTime = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      } else if (diffDays === 1) {
        formattedTime = "Yesterday";
      } else {
        formattedTime = d.toLocaleDateString([], { month: "short", day: "numeric" });
      }
    }

    conversations.push({
      id: conv.id,
      otherUserId,
      name: displayName,
      subtitle,
      avatarUrl,
      initials,
      projectTitle,
      lastMessage: conv.last_message_preview || "No messages yet",
      timestamp: formattedTime,
      unreadCount: unreadCount || 0,
      role: otherUser?.role || "user",
    });
  }

  return { error: null, data: conversations };
}

export async function getConversationMessages(conversationId: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required", data: [] };
  }

  if (!conversationId) {
    return { error: "Conversation ID required", data: [] };
  }

  // 1. Strict Server-Side Authorization: verify user is participant
  const { data: conv, error: convErr } = await adminClient
    .from("conversations")
    .select("id, participant_1, participant_2")
    .eq("id", conversationId)
    .maybeSingle();

  if (convErr || !conv) {
    return { error: "Conversation not found", data: [] };
  }

  if (conv.participant_1 !== user.id && conv.participant_2 !== user.id) {
    return {
      error: "Access Denied: You are not authorized to view this conversation.",
      data: [],
    };
  }

  // Freelancers can only open conversations once the client has sent the first message
  const { data: callerUser } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (callerUser?.role === "freelancer") {
    const otherUserId = conv.participant_1 === user.id ? conv.participant_2 : conv.participant_1;
    const { count: clientMsgCount } = await adminClient
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversationId)
      .eq("sender_id", otherUserId);

    if (!clientMsgCount || clientMsgCount === 0) {
      return {
        error: "You cannot access or send messages until the client messages you first.",
        data: [],
      };
    }
  }

  // 2. Mark unread messages as read for this participant
  const isP1 = conv.participant_1 === user.id;
  await adminClient
    .from("messages")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", user.id)
    .eq("is_read", false);

  // Reset unread count for current user
  if (isP1) {
    await adminClient
      .from("conversations")
      .update({ unread_count_1: 0 })
      .eq("id", conversationId);
  } else {
    await adminClient
      .from("conversations")
      .update({ unread_count_2: 0 })
      .eq("id", conversationId);
  }

  // 3. Fetch all messages in chronological order
  const { data: msgRows, error: msgErr } = await adminClient
    .from("messages")
    .select(`
      id,
      sender_id,
      content,
      file_url,
      file_name,
      file_size,
      is_read,
      created_at
    `)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (msgErr) {
    console.error("Error fetching messages:", msgErr);
    return { error: msgErr.message, data: [] };
  }

  const messages = (msgRows || []).map((m: any) => {
    const d = new Date(m.created_at);
    const hasValidAttachment = Boolean(
      (m.file_name && typeof m.file_name === "string" && m.file_name.trim()) ||
      (m.file_url && typeof m.file_url === "string" && m.file_url.trim() !== "#" && m.file_url.trim() !== "")
    );

    return {
      id: m.id,
      sender: m.sender_id === user.id ? ("me" as const) : ("them" as const),
      senderId: m.sender_id,
      text: m.content || "",
      timestamp: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      date: d.toLocaleDateString([], { month: "short", day: "numeric" }),
      isRead: m.is_read,
      attachment: hasValidAttachment
        ? {
            url: m.file_url && m.file_url.trim() !== "#" ? m.file_url : "#",
            name: m.file_name?.trim() || "Attachment",
            size: m.file_size
              ? `${(m.file_size / (1024 * 1024)).toFixed(1)} MB`
              : "Document",
          }
        : undefined,
    };
  });

  return { error: null, data: messages };
}

async function validateAndMaskMessagePayload(
  adminClient: any,
  userId: string,
  auditScopeId: string,
  formData: {
    content?: string;
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
  }
) {
  const cleanContent = formData.content?.trim() ? formData.content.trim() : null;
  const cleanFileName = formData.fileName?.trim() ? formData.fileName.trim() : null;
  const cleanFileUrl =
    formData.fileUrl?.trim() && formData.fileUrl.trim() !== "#" ? formData.fileUrl.trim() : null;
  const cleanFileSize =
    typeof formData.fileSize === "number" && !isNaN(formData.fileSize) && formData.fileSize > 0
      ? formData.fileSize
      : null;

  const hasAttachment = Boolean(cleanFileName || cleanFileUrl);

  if (!cleanContent && !hasAttachment) {
    return { error: "Message content or attachment is required" };
  }

  if (cleanFileName) {
    const extMatch = cleanFileName.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : "";
    const blockedExtensions = ["exe", "bat", "cmd", "sh", "vbs", "scr", "msi", "jar", "ps1", "com"];
    if (blockedExtensions.includes(ext)) {
      return {
        error: "File format not permitted for platform security reasons. Executable scripts cannot be shared.",
      };
    }
  }

  if (cleanFileSize && cleanFileSize > 25 * 1024 * 1024) {
    return { error: "File exceeds the maximum upload limit of 25MB." };
  }

  let maskedContent = cleanContent;
  let maskingWarning: string | undefined = undefined;

  if (cleanContent) {
    const maskResult = maskContactInformation(cleanContent);
    maskedContent = maskResult.maskedText;

    if (maskResult.hasViolations) {
      maskingWarning = maskResult.warningMessage;
      const auditRef = `MASK-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(7).toUpperCase()}`;
      await adminClient.from("transactions").insert({
        reference_id: auditRef,
        type: "contact_masking_audit",
        status: "logged",
        amount: maskResult.violationsCount,
        currency: "USD",
        description: `Direct contact info masked in ${auditScopeId}. Detected types: ${maskResult.violationTypes.join(", ")}`,
        from_user_id: userId,
        metadata: {
          scope_id: auditScopeId,
          violation_types: maskResult.violationTypes,
          violations_count: maskResult.violationsCount,
          timestamp: new Date().toISOString(),
        },
      });
    }
  }

  return {
    error: null,
    maskedContent,
    maskingWarning,
    cleanFileName,
    cleanFileUrl,
    cleanFileSize,
    hasAttachment,
  };
}

export async function resolveProposalChatContext(proposalId: string): Promise<{
  error: string | null;
  data: ProposalChatDraft | null;
}> {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required", data: null };
  }

  if (!proposalId) {
    return { error: "Proposal ID is required", data: null };
  }

  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile) {
    return { error: "Only clients can initiate chats from candidate proposals.", data: null };
  }

  const { data: proposal, error: propErr } = await adminClient
    .from("proposals")
    .select(`
      id,
      project_id,
      bid_amount,
      currency,
      status,
      project:projects(id, title, client_id, project_type),
      freelancer:freelancer_profiles(id, user_id, full_name, professional_headline, avatar_url)
    `)
    .eq("id", proposalId)
    .maybeSingle();

  if (propErr || !proposal || !proposal.project) {
    return { error: "Proposal not found", data: null };
  }

  if (proposal.project.client_id !== clientProfile.id) {
    return { error: "Access Denied: You do not own this project.", data: null };
  }

  if (proposal.status === "withdrawn") {
    return { error: "Cannot message on a withdrawn proposal.", data: null };
  }

  const freelancerUserId = proposal.freelancer?.user_id;
  if (!freelancerUserId) {
    return { error: "Freelancer account not found for this proposal.", data: null };
  }

  const [p1, p2] = [user.id, freelancerUserId].sort();
  const { data: existingConv } = await adminClient
    .from("conversations")
    .select("id")
    .eq("participant_1", p1)
    .eq("participant_2", p2)
    .eq("project_id", proposal.project_id)
    .maybeSingle();

  const recipientName = proposal.freelancer?.full_name || "Specialist";

  return {
    error: null,
    data: {
      proposalId: proposal.id,
      projectId: proposal.project_id,
      projectTitle: proposal.project.title || "Project Proposal",
      bidAmount: Number(proposal.bid_amount || 0),
      currency: proposal.currency || "USD",
      projectType: proposal.project.project_type || null,
      recipientUserId: freelancerUserId,
      recipientName,
      recipientSubtitle: proposal.freelancer?.professional_headline || "Verified Specialist",
      recipientAvatarUrl: proposal.freelancer?.avatar_url || null,
      recipientInitials: buildInitials(recipientName),
      existingConversationId: existingConv?.id || null,
    },
  };
}

export async function sendProposalInitialMessage(formData: {
  proposalId: string;
  content?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to send messages", data: null, conversationId: null };
  }

  const ctxRes = await resolveProposalChatContext(formData.proposalId);
  if (ctxRes.error || !ctxRes.data) {
    return { error: ctxRes.error || "Unable to start conversation", data: null, conversationId: null };
  }

  const ctx = ctxRes.data;
  const payload = await validateAndMaskMessagePayload(
    adminClient,
    user.id,
    `proposal ${ctx.proposalId}`,
    formData
  );
  if (payload.error) {
    return { error: payload.error, data: null, conversationId: null };
  }

  const [p1, p2] = [user.id, ctx.recipientUserId].sort();
  let convId = ctx.existingConversationId;
  let existingMsgCount = 0;

  if (!convId) {
    const { data: newConv, error: createConvErr } = await adminClient
      .from("conversations")
      .insert({
        participant_1: p1,
        participant_2: p2,
        project_id: ctx.projectId,
        last_message_at: new Date().toISOString(),
        last_message_preview: "",
        unread_count_1: 0,
        unread_count_2: 0,
      })
      .select("id")
      .single();

    if (createConvErr || !newConv?.id) {
      return {
        error: createConvErr?.message || "Failed to create conversation",
        data: null,
        conversationId: null,
      };
    }
    convId = newConv.id;
  } else {
    const { count } = await adminClient
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", convId);
    existingMsgCount = count || 0;
  }

  let contentToSave = payload.maskedContent;
  if (existingMsgCount === 0) {
    const projectHeader = `[Regarding Proposal • Project: "${ctx.projectTitle}"]`;
    if (contentToSave) {
      if (!contentToSave.startsWith("[Regarding Proposal")) {
        contentToSave = `${projectHeader}\n\n${contentToSave}`;
      }
    } else {
      contentToSave = `${projectHeader}\n\nShared an attachment regarding your proposal.`;
    }
  }

  const preview =
    contentToSave || (payload.cleanFileName ? `Attachment: ${payload.cleanFileName}` : "Attachment");

  const { data: newMsg, error: insertErr } = await adminClient
    .from("messages")
    .insert({
      conversation_id: convId,
      sender_id: user.id,
      content: contentToSave,
      file_url: payload.cleanFileUrl,
      file_name: payload.cleanFileName,
      file_size: payload.cleanFileSize,
      is_read: false,
    })
    .select()
    .single();

  if (insertErr || !newMsg) {
    return { error: insertErr?.message || "Failed to send message", data: null, conversationId: null };
  }

  const { data: convCounts } = await adminClient
    .from("conversations")
    .select("participant_1, unread_count_1, unread_count_2")
    .eq("id", convId)
    .single();

  const isP1 = convCounts?.participant_1 === user.id;
  await adminClient
    .from("conversations")
    .update({
      last_message_at: new Date().toISOString(),
      last_message_preview: preview,
      ...(isP1
        ? { unread_count_2: (convCounts?.unread_count_2 || 0) + 1 }
        : { unread_count_1: (convCounts?.unread_count_1 || 0) + 1 }),
    })
    .eq("id", convId);

  if (existingMsgCount === 0) {
    await adminClient.from("notifications").insert({
      user_id: ctx.recipientUserId,
      type: "new_message",
      title: `New message regarding "${ctx.projectTitle}"`,
      message: `Client sent you a message about your proposal for "${ctx.projectTitle}".`,
      action_url: `/dashboard/freelancer/messages?conversationId=${convId}`,
      metadata: {
        conversation_id: convId,
        project_id: ctx.projectId,
        proposal_id: ctx.proposalId,
      },
      is_read: false,
    });
  }

  revalidatePath("/dashboard/client/messages");
  revalidatePath("/dashboard/freelancer/messages");
  revalidatePath("/dashboard/freelancer/proposals");
  revalidatePath("/dashboard/messages");

  const d = new Date(newMsg.created_at);
  return {
    error: null,
    warning: payload.maskingWarning,
    conversationId: convId,
    data: {
      id: newMsg.id,
      sender: "me" as const,
      senderId: newMsg.sender_id,
      text: newMsg.content || "",
      timestamp: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      date: d.toLocaleDateString([], { month: "short", day: "numeric" }),
      isRead: false,
      attachment: payload.hasAttachment
        ? {
            url: payload.cleanFileUrl || "#",
            name: payload.cleanFileName || "Attachment",
            size: payload.cleanFileSize
              ? `${(payload.cleanFileSize / (1024 * 1024)).toFixed(1)} MB`
              : "Document",
          }
        : undefined,
    },
  };
}

export async function sendMessage(formData: {
  conversationId: string;
  content?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to send messages", data: null };
  }

  const { conversationId } = formData;

  if (!conversationId) {
    return { error: "Conversation ID is required", data: null };
  }

  // 1. Strict Server-Side Authorization: verify user is participant
  const { data: conv, error: convErr } = await adminClient
    .from("conversations")
    .select("id, project_id, participant_1, participant_2, unread_count_1, unread_count_2")
    .eq("id", conversationId)
    .maybeSingle();

  if (convErr || !conv) {
    return { error: "Conversation not found", data: null };
  }

  if (conv.participant_1 !== user.id && conv.participant_2 !== user.id) {
    return {
      error: "Access Denied: You are not authorized to send messages in this conversation.",
      data: null,
    };
  }

  // Freelancers cannot message a client unless the client has sent at least one message first
  const { data: callerUser } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const otherUserId = conv.participant_1 === user.id ? conv.participant_2 : conv.participant_1;
  if (callerUser?.role === "freelancer") {
    const { count: clientMsgCount } = await adminClient
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversationId)
      .eq("sender_id", otherUserId);

    if (!clientMsgCount || clientMsgCount === 0) {
      return {
        error: "You cannot message a client until the client sends you a message first.",
        data: null,
      };
    }
  }

  // 2. Validate & mask contact information
  const payload = await validateAndMaskMessagePayload(
    adminClient,
    user.id,
    `conversation ${conversationId}`,
    formData
  );
  if (payload.error) {
    return { error: payload.error, data: null };
  }

  let contentToSave = payload.maskedContent;
  // If client sends the very first message in a project-linked conversation, include project reference automatically
  if (conv.project_id && callerUser?.role === "client") {
    const { count: existingCount } = await adminClient
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversationId);

    if (!existingCount || existingCount === 0) {
      const { data: proj } = await adminClient
        .from("projects")
        .select("title")
        .eq("id", conv.project_id)
        .maybeSingle();

      if (proj?.title) {
        const projectHeader = `[Regarding Project: "${proj.title}"]`;
        contentToSave = contentToSave
          ? contentToSave.startsWith("[Regarding ")
            ? contentToSave
            : `${projectHeader}\n\n${contentToSave}`
          : `${projectHeader}\n\nShared an attachment regarding this project.`;
      }
    }
  }

  const isP1 = conv.participant_1 === user.id;

  // 3. Insert message into messages table with masked content
  const preview =
    contentToSave || (payload.cleanFileName ? `Attachment: ${payload.cleanFileName}` : "Attachment");
  const { data: newMsg, error: insertErr } = await adminClient
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content: contentToSave,
      file_url: payload.cleanFileUrl,
      file_name: payload.cleanFileName,
      file_size: payload.cleanFileSize,
      is_read: false,
    })
    .select()
    .single();

  if (insertErr || !newMsg) {
    console.error("Failed to insert message:", insertErr);
    return { error: insertErr?.message || "Failed to send message", data: null };
  }

  // 4. Update conversations table: update preview, timestamp, increment recipient unread count
  await adminClient
    .from("conversations")
    .update({
      last_message_at: new Date().toISOString(),
      last_message_preview: preview,
      ...(isP1
        ? { unread_count_2: (conv.unread_count_2 || 0) + 1 }
        : { unread_count_1: (conv.unread_count_1 || 0) + 1 }),
    })
    .eq("id", conversationId);

  revalidatePath("/dashboard/client/messages");
  revalidatePath("/dashboard/freelancer/messages");
  revalidatePath("/dashboard/messages");

  const d = new Date(newMsg.created_at);
  return {
    error: null,
    warning: payload.maskingWarning,
    data: {
      id: newMsg.id,
      sender: "me" as const,
      senderId: newMsg.sender_id,
      text: newMsg.content || "",
      timestamp: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      date: d.toLocaleDateString([], { month: "short", day: "numeric" }),
      isRead: false,
      attachment: payload.hasAttachment
        ? {
            url: payload.cleanFileUrl || "#",
            name: payload.cleanFileName || "Attachment",
            size: payload.cleanFileSize
              ? `${(payload.cleanFileSize / (1024 * 1024)).toFixed(1)} MB`
              : "Document",
          }
        : undefined,
    },
  };
}

export async function reportMessageAbuse(
  conversationId: string,
  reason: string,
  details?: string
) {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Authentication required." };
    }

    const { data: conv } = await adminClient
      .from("conversations")
      .select("id, participant_1, participant_2")
      .eq("id", conversationId)
      .maybeSingle();

    if (!conv) {
      return { error: "Conversation not found." };
    }

    const reportedUserId = conv.participant_1 === user.id ? conv.participant_2 : conv.participant_1;
    const refId = `ABUSE-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(7).toUpperCase()}`;

    await adminClient.from("transactions").insert({
      reference_id: refId,
      type: "messaging_abuse_report",
      status: "pending_review",
      amount: 0,
      currency: "USD",
      description: `Abuse report submitted: ${reason}. Details: ${details || "None"}`,
      from_user_id: user.id,
      to_user_id: reportedUserId,
      metadata: {
        conversation_id: conversationId,
        reported_user_id: reportedUserId,
        reason,
        details: details || "",
        created_at: new Date().toISOString(),
      },
    });

    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}
