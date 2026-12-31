"use client";

import * as React from "react";
import Link from "next/link";
import {
  Send,
  Paperclip,
  ShieldCheck,
  CheckCheck,
  Check,
  AlertTriangle,
  FileText,
  X,
  Download,
  CheckCircle2,
  Search,
  MessageSquare,
  ExternalLink,
  ChevronLeft,
  UserCheck,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getConversations,
  getConversationMessages,
  sendMessage,
  sendProposalInitialMessage,
  reportMessageAbuse,
  type ProposalChatDraft,
} from "@/app/actions/messages";
import { toast } from "sonner";

interface ConversationItem {
  id: string;
  otherUserId: string;
  name: string;
  subtitle: string;
  avatarUrl: string | null;
  initials: string;
  projectTitle: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  role: string;
  isDraftProposal?: boolean;
}

interface MessageItem {
  id: string;
  sender: "me" | "them";
  senderId: string;
  text: string;
  timestamp: string;
  date: string;
  isRead: boolean;
  attachment?: {
    url: string;
    name: string;
    size: string;
  };
}

interface MessagingWorkspaceProps {
  role: "client" | "freelancer";
  initialConversationId?: string;
  initialProposalDraft?: ProposalChatDraft | null;
}

export function MessagingWorkspace({
  role,
  initialConversationId,
  initialProposalDraft,
}: MessagingWorkspaceProps) {
  const [proposalDraft, setProposalDraft] = React.useState<ProposalChatDraft | null>(
    initialProposalDraft || null
  );
  const draftConvId = proposalDraft ? `draft-proposal-${proposalDraft.proposalId}` : null;

  const [conversations, setConversations] = React.useState<ConversationItem[]>([]);
  const [loadingConversations, setLoadingConversations] = React.useState(true);
  const [activeConvId, setActiveConvId] = React.useState<string | null>(null);

  const [messages, setMessages] = React.useState<MessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = React.useState(false);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [inputMessage, setInputMessage] = React.useState("");
  const [attachedFile, setAttachedFile] = React.useState<{
    name: string;
    size: string;
    bytes?: number;
    url?: string;
  } | null>(null);
  const [sending, setSending] = React.useState(false);

  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const sendingLockRef = React.useRef(false);

  // Dispute / Report Modal State
  const [reportModalOpen, setReportModalOpen] = React.useState(false);
  const [reportReason, setReportReason] = React.useState("Milestone scope clarification");
  const [reportNotes, setReportNotes] = React.useState("");
  const [submittingReport, setSubmittingReport] = React.useState(false);

  // 1. Fetch conversations on mount
  React.useEffect(() => {
    let isMounted = true;
    setLoadingConversations(true);

    getConversations()
      .then((res) => {
        if (!isMounted) return;
        if (res.data) {
          let list: ConversationItem[] = res.data;
          let selectedId: string | null = null;

          if (initialProposalDraft && !initialProposalDraft.existingConversationId) {
            const draftKey = `draft-proposal-${initialProposalDraft.proposalId}`;
            const draftItem: ConversationItem = {
              id: draftKey,
              otherUserId: initialProposalDraft.recipientUserId,
              name: initialProposalDraft.recipientName,
              subtitle: initialProposalDraft.recipientSubtitle,
              avatarUrl: initialProposalDraft.recipientAvatarUrl,
              initials: initialProposalDraft.recipientInitials,
              projectTitle: initialProposalDraft.projectTitle,
              lastMessage: "Start proposal conversation...",
              timestamp: "New",
              unreadCount: 0,
              role: "freelancer",
              isDraftProposal: true,
            };
            list = [draftItem, ...list];
            selectedId = draftKey;
          } else if (list.length > 0) {
            const found = initialConversationId
              ? list.find((c) => c.id === initialConversationId)
              : null;
            selectedId = found ? found.id : list[0].id;
          }

          setConversations(list);
          setActiveConvId(selectedId);
        } else if (res.error) {
          toast.error(res.error);
        }
      })
      .catch(() => {
        if (isMounted) toast.error("Failed to load conversations.");
      })
      .finally(() => {
        if (isMounted) setLoadingConversations(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialConversationId, initialProposalDraft]);

  // 2. Fetch messages when active conversation changes
  React.useEffect(() => {
    if (!activeConvId || activeConvId.startsWith("draft-proposal-")) {
      setMessages([]);
      return;
    }

    let isMounted = true;
    setLoadingMessages(true);

    getConversationMessages(activeConvId)
      .then((res) => {
        if (!isMounted) return;
        if (res.data) {
          setMessages(res.data);
          // Clear unread badge in state for this conversation
          setConversations((prev) =>
            prev.map((c) => (c.id === activeConvId ? { ...c, unreadCount: 0 } : c))
          );
        } else if (res.error) {
          toast.error(res.error);
          setMessages([]);
        }
      })
      .catch(() => {
        if (isMounted) toast.error("Failed to load message history.");
      })
      .finally(() => {
        if (isMounted) setLoadingMessages(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeConvId]);

  // Auto-scroll to bottom of messages
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loadingMessages]);

  const activeConversation = conversations.find((c) => c.id === activeConvId);

  // Filter conversations
  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.projectTitle.toLowerCase().includes(q) ||
      c.lastMessage.toLowerCase().includes(q)
    );
  });

  // Handle local file selection
  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      toast.error("File size exceeds 20MB limit.");
      return;
    }

    const formattedSize =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

    setAttachedFile({
      name: file.name,
      size: formattedSize,
      bytes: file.size,
      url: URL.createObjectURL(file),
    });
    toast.success(`Attached "${file.name}" (${formattedSize})`);
  }

  // Handle Send Message
  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConvId || sendingLockRef.current || sending) return;

    const textToSend = inputMessage.trim();
    const currentAttachment = attachedFile;
    if (!textToSend && !currentAttachment) return;

    sendingLockRef.current = true;
    setSending(true);
    try {
      const isDraft = Boolean(
        proposalDraft && draftConvId && activeConvId === draftConvId
      );

      if (isDraft && proposalDraft) {
        const res = await sendProposalInitialMessage({
          proposalId: proposalDraft.proposalId,
          content: textToSend || undefined,
          fileName: currentAttachment ? currentAttachment.name : undefined,
          fileUrl:
            currentAttachment && currentAttachment.url && currentAttachment.url !== "#"
              ? currentAttachment.url
              : undefined,
          fileSize: currentAttachment ? currentAttachment.bytes : undefined,
        });

        if (res?.error) {
          toast.error(res.error);
        } else if (res?.data && res.conversationId) {
          if (res.warning) {
            toast.warning(res.warning, { duration: 8000 });
          }
          const realConvId = res.conversationId;
          setConversations((prev) =>
            prev.map((c) =>
              c.id === activeConvId
                ? {
                    ...c,
                    id: realConvId,
                    isDraftProposal: false,
                    lastMessage: res.data.text || `Attachment: ${currentAttachment?.name}`,
                    timestamp: "Just now",
                  }
                : c
            )
          );
          setProposalDraft(null);
          setActiveConvId(realConvId);
          setMessages([res.data]);
          setInputMessage("");
          setAttachedFile(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
          if (typeof window !== "undefined") {
            window.history.replaceState(
              null,
              "",
              `/dashboard/client/messages?conversationId=${realConvId}`
            );
          }
        }
        return;
      }

      const res = await sendMessage({
        conversationId: activeConvId,
        content: textToSend || undefined,
        fileName: currentAttachment ? currentAttachment.name : undefined,
        fileUrl:
          currentAttachment && currentAttachment.url && currentAttachment.url !== "#"
            ? currentAttachment.url
            : undefined,
        fileSize: currentAttachment ? currentAttachment.bytes : undefined,
      });

      if (res?.error) {
        toast.error(res.error);
      } else if (res?.data) {
        if (res.warning) {
          toast.warning(res.warning, { duration: 8000 });
        }
        setMessages((prev) => [...prev, res.data]);
        setInputMessage("");
        setAttachedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        // Update last message preview in conversation list
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConvId
              ? {
                  ...c,
                  lastMessage: res.data.text || `Attachment: ${currentAttachment?.name}`,
                  timestamp: "Just now",
                }
              : c
          )
        );
      }
    } catch {
      toast.error("Failed to send message. Please retry.");
    } finally {
      sendingLockRef.current = false;
      setSending(false);
    }
  }

  // Handle dispute / abuse modal submission
  async function handleSubmitDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConvId) return;

    setSubmittingReport(true);
    try {
      const res = await reportMessageAbuse(activeConvId, reportReason, reportNotes);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Abuse report submitted. WEYVORA Trust & Safety team notified.");
        setReportModalOpen(false);
        setReportNotes("");
      }
    } catch {
      toast.error("Failed to submit report. Please try again.");
    } finally {
      setSubmittingReport(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E3DC]">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1A1915]">
            {role === "client" ? "Client Communications Workspace" : "Specialist Messages & Contracts"}
          </h1>
          <p className="text-xs text-[#7A7670] mt-0.5">
            {role === "client"
              ? "Directly communicate with your invited specialists, manage deliverables, and review scope."
              : "Communicate directly with hiring clients, review project milestones, and share technical deliverables."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="text-[11px] bg-[#F0F7FF] text-[#1B3A6B] border-[#B8D5F5] flex items-center gap-1.5 py-1 px-2.5"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#1B3A6B]" />
            Direct Workspace Chat
          </Badge>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReportModalOpen(true)}
            className="text-xs text-[#7A7670] border-[#E5E3DC] hover:text-[#B91C1C] hover:border-[#F5A8A8]"
          >
            <AlertTriangle className="h-3.5 w-3.5 mr-1 text-[#D97706]" />
            Resolution Center
          </Button>
        </div>
      </div>

      {/* Main Split Chat Layout */}
      <div className="card bg-white border border-[#E5E3DC] rounded-xl shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[640px]">
        {/* LEFT PANE: CONVERSATION LIST (4 cols) */}
        <div className="md:col-span-4 border-r border-[#E5E3DC] flex flex-col bg-[#FAF9F5]">
          {/* Search Bar */}
          <div className="p-3 border-b border-[#E5E3DC] bg-white">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#7A7670]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations or projects..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F7F6F3] border border-[#E5E3DC] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1B3A6B]"
              />
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#E5E3DC]">
            {loadingConversations ? (
              <div className="p-6 text-center text-xs text-[#7A7670] space-y-2">
                <div className="w-8 h-8 rounded-full border-2 border-[#1B3A6B] border-t-transparent animate-spin mx-auto" />
                <p>Loading your conversations...</p>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#7A7670] space-y-3">
                <MessageSquare className="h-8 w-8 text-[#A8A29E] mx-auto" />
                <p className="font-semibold text-[#1A1915]">No conversations found</p>
                <p className="max-w-[220px] mx-auto">
                  {role === "client"
                    ? "Message bidding candidates from your proposal review pages, or invite specialists directly."
                    : "Conversations appear here once a client sends you the first message regarding a proposal, invitation, or contract."}
                </p>
                {role === "client" ? (
                  <Link href="/freelancers">
                    <Button variant="outline" size="sm" className="text-xs mt-2">
                      <UserCheck className="h-3.5 w-3.5 mr-1" /> Find Talent
                    </Button>
                  </Link>
                ) : (
                  <Link href="/dashboard/freelancer/projects">
                    <Button variant="outline" size="sm" className="text-xs mt-2">
                      <Briefcase className="h-3.5 w-3.5 mr-1" /> Browse Projects
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.id === activeConvId;
                return (
                  <button
                    key={conv.id}
                    id={`conv-item-${conv.id}`}
                    data-name={conv.name}
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className={`w-full text-left p-4 transition-colors flex items-start gap-3 cursor-pointer ${
                      isActive
                        ? "bg-white border-l-4 border-l-[#1B3A6B] shadow-2xs"
                        : "hover:bg-[#F2F1EC]"
                    }`}
                  >
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-[#1B3A6B] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {conv.initials}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-bold text-xs text-[#1A1915] truncate">
                          {conv.name}
                        </span>
                        <span className="text-[10px] text-[#7A7670] shrink-0">
                          {conv.timestamp}
                        </span>
                      </div>

                      {conv.projectTitle && (
                        <div className="mb-1">
                          <span className="inline-block text-[10px] font-semibold text-[#1B3A6B] bg-[#EBF3FB] px-1.5 py-0.2 rounded truncate max-w-full">
                            {conv.projectTitle}
                          </span>
                        </div>
                      )}

                      <p className="text-xs text-[#57534E] truncate">
                        {conv.lastMessage}
                      </p>
                    </div>

                    {conv.unreadCount > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 bg-[#1B3A6B] text-white text-[10px] font-bold rounded-full">
                        {conv.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE: ACTIVE CHAT & MESSAGES (8 cols) */}
        <div className="md:col-span-8 flex flex-col bg-white">
          {activeConversation ? (
            <>
              {/* Active Conversation Header */}
              <div className="p-4 border-b border-[#E5E3DC] flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1B3A6B] text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {activeConversation.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-[#1A1915]">
                        {activeConversation.name}
                      </h2>
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-[#F2F1EC] text-[#57534E] border-[#E5E3DC]"
                      >
                        {activeConversation.role === "client" ? "Hiring Client" : "Verified Specialist"}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#7A7670] mt-0.5">
                      {activeConversation.projectTitle
                        ? `Project: ${activeConversation.projectTitle}`
                        : activeConversation.subtitle}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 text-xs text-green-700 font-medium">
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  Active
                </div>
              </div>

              {/* Messages Thread */}
              {/* Anti-Circumvention & Privacy Banner */}
              <div className="mx-4 mt-3 p-2.5 rounded-lg bg-blue-50/70 border border-blue-200/80 text-[11px] text-blue-900 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#1B3A6B] shrink-0" />
                  <span>
                    <strong>Workspace Messaging:</strong> Keep pre-contract scope and deliverables in this thread. Contact details and external links may be masked prior to hiring.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="text-[10px] text-red-600 hover:text-red-700 font-semibold underline shrink-0"
                >
                  Report Violation
                </button>
              </div>

              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-[#FAF9F5]/40">
                {loadingMessages ? (
                  <div className="p-12 text-center text-xs text-[#7A7670]">
                    Loading message history...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#7A7670] space-y-2 max-w-md mx-auto">
                    <MessageSquare className="h-6 w-6 text-[#A8A29E] mx-auto" />
                    {activeConversation.isDraftProposal && proposalDraft ? (
                      <>
                        <p className="font-semibold text-[#1A1915]">
                          Start conversation regarding &ldquo;{proposalDraft.projectTitle}&rdquo;
                        </p>
                        <p className="text-[11px] leading-relaxed">
                          Your first message to <strong>{proposalDraft.recipientName}</strong> will automatically include the project title so they know which proposal you are messaging about.
                        </p>
                      </>
                    ) : (
                      <p>No messages in this conversation yet. Send the first message below.</p>
                    )}
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender === "me";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl p-3.5 shadow-2xs space-y-2 ${
                            isMe
                              ? "bg-[#1B3A6B] text-white rounded-br-xs"
                              : "bg-white text-[#1A1915] border border-[#E5E3DC] rounded-bl-xs"
                          }`}
                        >
                          {/* Text Content */}
                          {msg.text && (
                            <p className="text-xs leading-relaxed whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>
                          )}

                          {/* Attachment Box */}
                          {msg.attachment && msg.attachment.name && msg.attachment.name.trim() !== "" && (
                            <div
                              className={`p-2 rounded-lg flex items-center justify-between gap-3 text-xs ${
                                isMe
                                  ? "bg-white/10 text-white border border-white/20"
                                  : "bg-[#F7F6F3] text-[#1A1915] border border-[#E5E3DC]"
                              }`}
                            >
                              <div className="flex items-center gap-2 truncate">
                                <FileText className="h-4 w-4 shrink-0" />
                                <div className="truncate">
                                  <p className="font-semibold truncate">{msg.attachment.name}</p>
                                  <p className="text-[10px] opacity-75">{msg.attachment.size}</p>
                                </div>
                              </div>
                              {msg.attachment.url && msg.attachment.url !== "#" ? (
                                <a
                                  href={msg.attachment.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  download={msg.attachment.name}
                                  className="p-1 rounded hover:bg-black/10 shrink-0"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              ) : (
                                <span className="p-1 text-[10px] opacity-60">Attached</span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Timestamp & Status */}
                        <div
                          className={`flex items-center gap-1 mt-1 text-[10px] text-[#7A7670] ${
                            isMe ? "pr-1" : "pl-1"
                          }`}
                        >
                          <span>{msg.timestamp}</span>
                          {isMe && (
                            <span>
                              {msg.isRead ? (
                                <CheckCheck className="h-3 w-3 text-[#1B3A6B]" />
                              ) : (
                                <Check className="h-3 w-3 text-[#7A7670]" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <div className="p-3 border-t border-[#E5E3DC] bg-white space-y-2">
                {/* File Attachment Pill Preview */}
                {attachedFile && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F0F7FF] border border-[#B8D5F5] text-xs text-[#1B3A6B]">
                    <FileText className="h-3.5 w-3.5" />
                    <span className="font-semibold truncate max-w-[200px]">
                      {attachedFile.name}
                    </span>
                    <span className="text-[10px] text-[#7A7670]">({attachedFile.size})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachedFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-[#7A7670] hover:text-[#1A1915] ml-1"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                  {/* Hidden File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach technical specification, design, or deliverable (max 20MB)"
                    className="p-2 text-[#7A7670] hover:text-[#1A1915] hover:bg-[#F2F1EC] rounded-lg transition-colors cursor-pointer"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>

                  <input
                    id="message-input"
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={
                      activeConversation.isDraftProposal && proposalDraft
                        ? `Message ${proposalDraft.recipientName} about "${proposalDraft.projectTitle}"...`
                        : "Type a message or milestone deliverable update..."
                    }
                    className="flex-1 text-xs px-3 py-2 bg-[#F7F6F3] border border-[#E5E3DC] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1B3A6B]"
                  />

                  <Button
                    id="send-message-btn"
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={sending}
                    disabled={sending || (!inputMessage.trim() && !attachedFile)}
                    className="px-3"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>

                <p className="text-[10px] text-[#7A7670] text-center">
                  WEYVORA escrow terms apply. Direct contact info sharing is prohibited for client and specialist security.
                </p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-xs text-[#7A7670] space-y-3">
              <MessageSquare className="h-10 w-10 text-[#D6D3D1]" />
              <p className="font-semibold text-sm text-[#1A1915]">No conversation selected</p>
              <p className="max-w-xs">
                Select a conversation from the left to view milestone history, project requirements, and send messages.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* DISPUTE RESOLUTION MODAL */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="card p-6 bg-white border border-[#E5E3DC] rounded-xl shadow-lg max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DC]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1A1915]">
                <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                Escrow Mediation & Resolution Center
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="text-[#7A7670] hover:text-[#1A1915]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#7A7670]">
              If a milestone deliverable does not match the agreed specification or requires neutral mediation, WEYVORA Escrow Support can assist.
            </p>

            <form onSubmit={handleSubmitDispute} className="space-y-4">
              <div>
                <label className="label label-required">Mediation Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="input cursor-pointer"
                >
                  <option value="Milestone scope clarification">Milestone scope clarification</option>
                  <option value="Deliverable quality review">Deliverable quality review</option>
                  <option value="Unresponsive participant">Unresponsive participant</option>
                  <option value="Contract cancellation request">Contract cancellation request</option>
                  <option value="Other dispute">Other dispute</option>
                </select>
              </div>

              <div>
                <label className="label label-required">Detailed Description</label>
                <textarea
                  required
                  rows={4}
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Explain the specific issue, milestone deliverable ID, or requested resolution..."
                  className="input resize-y"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setReportModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submittingReport}
                  disabled={submittingReport}
                >
                  Submit for Mediation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
