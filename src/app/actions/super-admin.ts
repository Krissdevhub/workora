"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import {
  getAdminSession,
  requireAdminPermission,
  requireSuperAdmin,
  AdminRole,
  AdminSession,
} from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit";
import { parseHiringMetadata } from "@/lib/client-utils";
import {
  EmailSendResult,
  sendAccountVerificationDecisionEmail,
} from "@/lib/email/resend";

async function resolveSignedVerificationDoc(
  adminClient: any,
  role: "client" | "freelancer",
  userId: string,
  fallbackDoc?: any
) {
  let docMeta = fallbackDoc && fallbackDoc.path ? fallbackDoc : null;

  try {
    const { data: settingRow } = await adminClient
      .from("platform_settings")
      .select("value_json")
      .eq("key", `verification_doc:${role}:${userId}`)
      .maybeSingle();

    if (settingRow?.value_json?.path) {
      docMeta = settingRow.value_json;
    }
  } catch {
    // Non-blocking fallback
  }

  if (!docMeta?.path) return null;

  let signedUrl: string | null = null;
  try {
    const bucket = docMeta.bucket || "verification-docs";
    const { data: signed } = await adminClient.storage
      .from(bucket)
      .createSignedUrl(docMeta.path, 3600);
    if (signed?.signedUrl) {
      signedUrl = signed.signedUrl;
    }
  } catch {
    signedUrl = null;
  }

  return {
    fileName: docMeta.fileName || "Verification Document",
    fileSize: docMeta.fileSize || "",
    mimeType: docMeta.mimeType || "",
    uploadedAt: docMeta.uploadedAt || null,
    bucket: docMeta.bucket || "verification-docs",
    path: docMeta.path,
    signedUrl,
  };
}

// ==========================================
// 1. EXECUTIVE DASHBOARD & OVERVIEW
// ==========================================

export async function getSuperAdminDashboardMetrics() {
  const session = await requireAdminPermission("audit:read");
  const adminClient = (await createAdminClient()) as any;

  try {
    const [
      usersRes,
      projectsRes,
      contractsRes,
      milestonesRes,
      transactionsRes,
      disputesRes,
      verificationsFreelancerRes,
      verificationsClientRes,
      withdrawalsRes,
      recentAuditRes,
      platformSettingsRes,
    ] = await Promise.all([
      adminClient.from("users").select("id, role, profile_status, is_active, created_at"),
      adminClient.from("projects").select("id, status, budget_max, created_at"),
      adminClient.from("contracts").select("id, status, total_amount, platform_commission_amount, created_at"),
      adminClient.from("milestones").select("id, amount, status"),
      adminClient.from("transactions").select("id, amount, type, status, created_at"),
      adminClient.from("disputes").select("id, status"),
      adminClient.from("freelancer_profiles").select("id, user_id, identity_verification_status"),
      adminClient.from("client_profiles").select("id, user_id, business_verification_status"),
      adminClient.from("withdrawal_requests").select("id, amount, status"),
      adminClient
        .from("admin_audit_logs")
        .select("*, admin:users!admin_audit_logs_admin_id_fkey(id, email)")
        .order("created_at", { ascending: false })
        .limit(10),
      adminClient
        .from("platform_settings")
        .select("key, value")
        .in("key", ["commission_rate", "payment_enabled", "payment_collection_enabled"]),
    ]);

    const users = usersRes.data || [];
    const projects = projectsRes.data || [];
    const contracts = contractsRes.data || [];
    const milestones = milestonesRes.data || [];
    const transactions = transactionsRes.data || [];
    const disputes = disputesRes.data || [];
    const freelancerProfiles = verificationsFreelancerRes.data || [];
    const clientProfiles = verificationsClientRes.data || [];
    const withdrawals = withdrawalsRes.data || [];
    const platformSettings = platformSettingsRes.data || [];

    const commissionSetting = platformSettings.find((s: any) => s.key === "commission_rate")?.value;
    const parsedRate = commissionSetting ? Number(commissionSetting) : 0.05;
    const commissionRatePercent = Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate * 100 : 5;

    const paymentEnabledSetting = platformSettings.find(
      (s: any) =>
        (s.key === "payment_collection_enabled" || s.key === "payment_enabled") &&
        s.value === "true"
    );
    const paymentsLive = Boolean(paymentEnabledSetting) || process.env.PAYMENT_PROVIDER_ENABLED === "true";

    // Financial aggregates
    const completedTx = transactions.filter((t: any) => t.status === "completed");
    const grossVolume = completedTx.reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);
    
    // Commission collected
    const commissionContracts = contracts.filter((c: any) => c.status === "completed" || c.status === "active");
    const totalCommission = commissionContracts.reduce(
      (sum: number, c: any) => sum + Number(c.platform_commission_amount || 0),
      0
    );

    // Active escrow held in funded / submitted milestones (actual custody)
    const activeMilestones = milestones.filter(
      (m: any) => m.status === "submitted" || m.status === "funded"
    );
    const activeEscrow = activeMilestones.reduce((sum: number, m: any) => sum + Number(m.amount || 0), 0);

    // Pending payouts
    const pendingWithdrawals = withdrawals.filter(
      (w: any) => w.status === "pending" || w.status === "under_review"
    );
    const pendingWithdrawalAmount = pendingWithdrawals.reduce(
      (sum: number, w: any) => sum + Number(w.amount || 0),
      0
    );

    const pendingUserIds = new Set(
      users.filter((u: any) => u.profile_status === "pending_verification").map((u: any) => u.id)
    );

    return {
      session,
      users: {
        total: users.length,
        clients: users.filter((u: any) => u.role === "client").length,
        freelancers: users.filter((u: any) => u.role === "freelancer").length,
        admins: users.filter((u: any) => u.role === "admin").length,
        pendingReview: pendingUserIds.size,
        suspended: users.filter((u: any) => u.profile_status === "suspended" || u.profile_status === "banned").length,
      },
      projects: {
        total: projects.length,
        published: projects.filter((p: any) => p.status === "published" || p.status === "receiving_proposals").length,
        inProgress: projects.filter((p: any) => p.status === "in_progress" || p.status === "awarded").length,
        completed: projects.filter((p: any) => p.status === "completed").length,
      },
      contracts: {
        total: contracts.length,
        active: contracts.filter((c: any) => c.status === "active").length,
        completed: contracts.filter((c: any) => c.status === "completed").length,
        disputed: contracts.filter((c: any) => c.status === "disputed").length,
      },
      finance: {
        grossVolume,
        totalCommission,
        commissionRatePercent,
        activeEscrow,
        pendingWithdrawalsCount: pendingWithdrawals.length,
        pendingWithdrawalAmount,
        isSandbox: !paymentsLive,
      },
      trustAndSafety: {
        openDisputes: disputes.filter((d: any) => d.status === "open" || d.status === "under_review").length,
        pendingIdentityVerifications: freelancerProfiles.filter(
          (f: any) => f.identity_verification_status === "pending" || pendingUserIds.has(f.user_id)
        ).length,
        pendingBusinessVerifications: clientProfiles.filter(
          (c: any) => c.business_verification_status === "pending" || pendingUserIds.has(c.user_id)
        ).length,
      },
      recentActivity: recentAuditRes.data || [],
    };
  } catch (error: any) {
    console.error("getSuperAdminDashboardMetrics error:", error);
    throw new Error(error.message || "Failed to load dashboard metrics");
  }
}

// ==========================================
// 2. CLIENT MANAGEMENT
// ==========================================

export async function getAdminClientsDirectory(options?: {
  search?: string;
  status?: string;
  verification?: string;
  page?: number;
  limit?: number;
}) {
  await requireAdminPermission("users:read");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("client_profiles")
    .select(
      `
      id,
      user_id,
      full_name,
      company_name,
      company_website,
      industry,
      country,
      timezone,
      business_verification_status,
      total_projects_posted,
      total_spent,
      rating,
      created_at,
      user:users!client_profiles_user_id_fkey(id, email, role, profile_status, is_active, last_seen_at)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (options?.search) {
    query = query.or(
      `full_name.ilike.%${options.search}%,company_name.ilike.%${options.search}%,industry.ilike.%${options.search}%`
    );
  }

  if (options?.verification && options.verification !== "all") {
    query = query.eq("business_verification_status", options.verification);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminClientsDirectory error:", error);
    return { clients: [], total: 0, page, limit, totalPages: 0 };
  }

  let filtered = data || [];
  if (options?.status && options.status !== "all") {
    filtered = filtered.filter((c: any) => c.user?.profile_status === options.status);
  }

  // Live reconciliation: Ensure directory counts exactly match actual database records
  const [liveProjectsRes, liveTxsRes] = await Promise.all([
    adminClient.from("projects").select("id, client_id"),
    adminClient.from("transactions").select("id, from_user_id, amount, status").eq("status", "completed"),
  ]);

  const liveProjects = liveProjectsRes.data || [];
  const liveTxs = liveTxsRes.data || [];

  const reconciledClients = filtered.map((c: any) => {
    const realProjects = liveProjects.filter(
      (p: any) => p.client_id === c.id || p.client_id === c.user_id
    ).length;
    const realSpent = liveTxs
      .filter((t: any) => t.from_user_id === c.user_id || t.from_user_id === c.id)
      .reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);

    return {
      ...c,
      total_projects_posted: realProjects,
      total_spent: realSpent,
    };
  });

  return {
    clients: reconciledClients,
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function getAdminClientDetails(clientId: string) {
  await requireAdminPermission("users:read");
  const adminClient = (await createAdminClient()) as any;

  const { data: client, error: clientErr } = await adminClient
    .from("client_profiles")
    .select(
      `
      *,
      user:users!client_profiles_user_id_fkey(id, email, role, profile_status, is_active, is_verified, onboarding_completed, onboarding_step, created_at, last_seen_at)
    `
    )
    .eq("id", clientId)
    .single();

  if (clientErr || !client) {
    throw new Error("Client record not found");
  }

  // Resilient ownership query: match client_profiles.id OR users.id + full post-verification activity
  const [projectsRes, contractsRes, auditRes, clientTxsRes, walletRes, paymentOrdersRes, reviewsRes] =
    await Promise.all([
      adminClient
        .from("projects")
        .select("id, title, status, budget_min, budget_max, currency, created_at, proposal_count")
        .or(`client_id.eq.${client.id},client_id.eq.${client.user_id}`)
        .order("created_at", { ascending: false }),
      adminClient
        .from("contracts")
        .select(`
          id,
          title,
          total_amount,
          currency,
          status,
          created_at,
          freelancer:freelancer_profiles(id, full_name)
        `)
        .or(`client_id.eq.${client.id},client_id.eq.${client.user_id}`)
        .order("created_at", { ascending: false }),
      adminClient
        .from("admin_audit_logs")
        .select("*, admin:users!admin_audit_logs_admin_id_fkey(email)")
        .or(`resource_id.eq.${client.user_id},resource_id.eq.${client.id}`)
        .order("created_at", { ascending: false }),
      adminClient
        .from("transactions")
        .select("*")
        .or(`from_user_id.eq.${client.user_id},from_user_id.eq.${client.id}`)
        .order("created_at", { ascending: false }),
      adminClient
        .from("wallets")
        .select("*")
        .eq("user_id", client.user_id)
        .maybeSingle(),
      adminClient
        .from("payment_orders")
        .select("id, order_reference, amount_minor, platform_fee_minor, wallet_credit_minor, currency, status, utr_reference, created_at, verified_at")
        .eq("user_id", client.user_id)
        .order("created_at", { ascending: false })
        .limit(25),
      adminClient
        .from("reviews")
        .select("id, rating, title, comment, is_public, created_at, contract:contracts(id, title)")
        .or(`reviewer_id.eq.${client.user_id},reviewee_id.eq.${client.user_id}`)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const onboardingMetadata = parseHiringMetadata(client.hiring_requirements);
  const verificationDocument = await resolveSignedVerificationDoc(
    adminClient,
    "client",
    client.user_id,
    onboardingMetadata.verification_doc
  );

  const projects = projectsRes.data || [];
  const contracts = contractsRes.data || [];
  const auditLogs = auditRes.data || [];
  const transactions = clientTxsRes.data || [];
  const wallet = walletRes.data || null;
  const paymentOrders = paymentOrdersRes.data || [];
  const reviews = reviewsRes.data || [];

  // Fetch milestones for all contracts
  const contractIds = contracts.map((c: any) => c.id);
  const { data: milestonesData } =
    contractIds.length > 0
      ? await adminClient
          .from("milestones")
          .select("*")
          .in("contract_id", contractIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  const milestones = milestonesData || [];

  // Reconcile completed financial transactions
  const completedTxs = transactions.filter((t: any) => t.status === "completed");
  const completedSpend = completedTxs.reduce(
    (sum: number, t: any) => sum + Number(t.amount || 0),
    0
  );

  // Reconcile active escrow held in unfunded / submitted milestones
  const activeEscrow = milestones
    .filter((m: any) => m.status === "submitted" || m.status === "funded")
    .reduce((sum: number, m: any) => sum + Number(m.amount || 0), 0);

  // Group contracts by status
  const activeContracts = contracts.filter((c: any) => c.status === "active");
  const completedContracts = contracts.filter((c: any) => c.status === "completed");
  const disputedContracts = contracts.filter((c: any) => c.status === "disputed");
  const cancelledContracts = contracts.filter((c: any) => c.status === "cancelled");

  return {
    client,
    onboardingMetadata,
    verificationDocument,
    wallet,
    paymentOrders,
    reviews,
    projects,
    contracts,
    milestones,
    transactions,
    financialSummary: {
      totalSpent: completedSpend,
      activeEscrow,
      totalContractsCount: contracts.length,
      activeContractsCount: activeContracts.length,
      completedContractsCount: completedContracts.length,
      disputedContractsCount: disputedContracts.length,
      cancelledContractsCount: cancelledContracts.length,
    },
    categorizedContracts: {
      active: activeContracts,
      completed: completedContracts,
      disputed: disputedContracts,
      cancelled: cancelledContracts,
    },
    auditLogs,
  };
}

export async function updateClientAccountStatus(
  userId: string,
  newStatus: "active" | "suspended" | "banned",
  reason: string
) {
  const session = await requireAdminPermission("users:suspend");
  const adminClient = (await createAdminClient()) as any;

  if (!reason || reason.trim().length < 5) {
    throw new Error("A detailed justification reason (minimum 5 characters) is required for audit compliance.");
  }

  const { data: userBefore } = await adminClient
    .from("users")
    .select("id, email, profile_status, is_active")
    .eq("id", userId)
    .single();

  if (!userBefore) throw new Error("Target user account not found");

  const { data: updated, error } = await adminClient
    .from("users")
    .update({
      profile_status: newStatus,
      is_active: newStatus === "active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  let emailDelivery: EmailSendResult | null = null;
  if (newStatus === "active" && userBefore.profile_status !== "active" && userBefore.email) {
    emailDelivery = await sendAccountVerificationDecisionEmail({
      toEmail: userBefore.email,
      recipientName: userBefore.email.split("@")[0] || "Client",
      role: "client",
      decision: "verified",
      notes: reason,
      dashboardPath: "/dashboard/client",
    });
  }

  await logAdminAction({
    adminId: session.userId,
    action: `USER_STATUS_CHANGE:${newStatus.toUpperCase()}`,
    resourceType: "user",
    resourceId: userId,
    oldValues: { profile_status: userBefore.profile_status, is_active: userBefore.is_active },
    newValues: { profile_status: newStatus, is_active: newStatus === "active" },
    notes: reason,
  });

  revalidatePath("/super-admin/clients");
  revalidatePath("/super-admin/accounts");
  return { success: true, updated, emailDelivery };
}

export async function verifyClientBusinessStatus(
  profileId: string,
  newStatus: "verified" | "rejected" | "pending" | "unverified",
  notes: string
) {
  const session = await requireAdminPermission("verifications:decide");
  const adminClient = (await createAdminClient()) as any;

  const { data: before } = await adminClient
    .from("client_profiles")
    .select("id, user_id, full_name, company_name, business_verification_status")
    .eq("id", profileId)
    .single();

  if (!before) throw new Error("Client profile not found");

  const updates: any = {
    business_verification_status: newStatus,
    business_verified_at: newStatus === "verified" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error } = await adminClient
    .from("client_profiles")
    .update(updates)
    .eq("id", profileId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Sync user account activation when Super Admin approves client verification
  if (newStatus === "verified" && before.user_id) {
    await adminClient
      .from("users")
      .update({
        profile_status: "active",
        is_active: true,
        is_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", before.user_id);

    try {
      await adminClient.from("notifications").insert({
        user_id: before.user_id,
        type: "new_message",
        title: "Client Account Approved & Activated",
        message: "Your company verification was approved by Super Admin. Your WEYVORA client workspace is now unlocked.",
        action_url: "/dashboard/client",
        is_read: false,
      });
    } catch {
      // Non-blocking notification
    }
  }

  let emailDelivery: EmailSendResult | null = null;
  if ((newStatus === "verified" || newStatus === "rejected") && before.user_id) {
    const { data: targetUser } = await adminClient
      .from("users")
      .select("email")
      .eq("id", before.user_id)
      .maybeSingle();

    if (targetUser?.email) {
      emailDelivery = await sendAccountVerificationDecisionEmail({
        toEmail: targetUser.email,
        recipientName:
          before.company_name || before.full_name || targetUser.email.split("@")[0] || "Client",
        role: "client",
        decision: newStatus,
        notes,
        dashboardPath: "/dashboard/client",
      });
    }
  }

  await logAdminAction({
    adminId: session.userId,
    action: `VERIFY_CLIENT_BUSINESS:${newStatus.toUpperCase()}`,
    resourceType: "client_profile",
    resourceId: profileId,
    oldValues: { business_verification_status: before.business_verification_status },
    newValues: { ...updates, emailDelivery },
    notes: notes || `Business verification updated to ${newStatus}`,
  });

  revalidatePath("/super-admin/clients");
  revalidatePath("/super-admin/verifications");
  revalidatePath("/super-admin");
  revalidatePath("/dashboard/client");
  revalidatePath("/pending-review");
  return { success: true, updated, emailDelivery };
}

// ==========================================
// 3. FREELANCER MANAGEMENT
// ==========================================

export async function getAdminFreelancersDirectory(options?: {
  search?: string;
  status?: string;
  verification?: string;
  page?: number;
  limit?: number;
}) {
  await requireAdminPermission("users:read");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("freelancer_profiles")
    .select(
      `
      id,
      user_id,
      full_name,
      professional_headline,
      hourly_rate,
      preferred_currency,
      country,
      timezone,
      identity_verification_status,
      total_earned,
      available_balance,
      total_projects_completed,
      rating,
      created_at,
      user:users!freelancer_profiles_user_id_fkey(id, email, role, profile_status, is_active, last_seen_at)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (options?.search) {
    query = query.or(
      `full_name.ilike.%${options.search}%,professional_headline.ilike.%${options.search}%,country.ilike.%${options.search}%`
    );
  }

  if (options?.verification && options.verification !== "all") {
    query = query.eq("identity_verification_status", options.verification);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminFreelancersDirectory error:", error);
    return { freelancers: [], total: 0, page, limit, totalPages: 0 };
  }

  let filtered = data || [];
  if (options?.status && options.status !== "all") {
    filtered = filtered.filter((f: any) => f.user?.profile_status === options.status);
  }

  // Live reconciliation: contracts count and financial balances
  const { data: liveContracts } = await adminClient
    .from("contracts")
    .select("id, freelancer_id, status");

  const contractIds = (liveContracts || []).map((c: any) => c.id);
  const { data: liveMilestones } = contractIds.length > 0
    ? await adminClient
        .from("milestones")
        .select("id, contract_id, amount, status")
        .eq("status", "approved")
    : { data: [] };

  const { data: liveWithdrawals } = await adminClient
    .from("withdrawal_requests")
    .select("id, freelancer_id, amount, status");

  const reconciledFreelancers = filtered.map((f: any) => {
    const userContracts = (liveContracts || []).filter(
      (c: any) => c.freelancer_id === f.id || c.freelancer_id === f.user_id
    );
    const contractsCount = userContracts.length;
    const completedCount = userContracts.filter((c: any) => c.status === "completed").length;
    const userContractIds = userContracts.map((c: any) => c.id);

    const approvedForFreelancer = (liveMilestones || []).filter((m: any) =>
      userContractIds.includes(m.contract_id)
    );
    const grossApproved = approvedForFreelancer.reduce((sum: number, m: any) => sum + Number(m.amount || 0), 0);
    // Platform rule: 95% net take-home earnings after 5% platform commission
    const liveNetEarned = grossApproved * 0.95;

    const userWithdrawals = (liveWithdrawals || []).filter(
      (w: any) => w.freelancer_id === f.id &&
                  (w.status === "completed" || w.status === "approved" || w.status === "paid" || w.status === "pending")
    );
    const totalWithdrawnOrPending = userWithdrawals.reduce((sum: number, w: any) => sum + Number(w.amount || 0), 0);
    const calculatedAvailable = Math.max(0, liveNetEarned - totalWithdrawnOrPending);

    const totalEarned = Number(f.total_earned || 0) > 0 ? Number(f.total_earned) : liveNetEarned;
    const availableBalance = Number(f.available_balance || 0) > 0 ? Number(f.available_balance) : calculatedAvailable;

    return {
      ...f,
      contractsCount,
      total_projects_completed: completedCount > 0 ? completedCount : Number(f.total_projects_completed || 0),
      total_earned: totalEarned,
      available_balance: availableBalance,
    };
  });

  return {
    freelancers: reconciledFreelancers,
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function getAdminFreelancerDetails(freelancerId: string) {
  await requireAdminPermission("users:read");
  const adminClient = (await createAdminClient()) as any;

  const { data: freelancer, error: fErr } = await adminClient
    .from("freelancer_profiles")
    .select(
      `
      *,
      user:users!freelancer_profiles_user_id_fkey(id, email, role, profile_status, is_active, is_verified, onboarding_completed, onboarding_step, created_at, last_seen_at)
    `
    )
    .eq("id", freelancerId)
    .single();

  if (fErr || !freelancer) {
    throw new Error("Freelancer record not found");
  }

  const [
    skillsRes,
    certificatesRes,
    attemptsRes,
    contractsRes,
    auditRes,
    withdrawalsRes,
    experiencesRes,
    educationRes,
    portfoliosRes,
    proposalsRes,
    walletRes,
    reviewsRes,
  ] = await Promise.all([
    adminClient
      .from("freelancer_skills")
      .select("*, skill:skills(name, slug)")
      .eq("freelancer_id", freelancer.id),
    adminClient
      .from("certificates")
      .select("*, assessment:assessments(title, slug)")
      .eq("user_id", freelancer.user_id)
      .order("issued_at", { ascending: false }),
    adminClient
      .from("assessment_attempts")
      .select("*, assessment:assessments(title, slug)")
      .eq("user_id", freelancer.user_id)
      .order("created_at", { ascending: false }),
    adminClient
      .from("contracts")
      .select(`
        id,
        title,
        total_amount,
        freelancer_amount,
        currency,
        status,
        created_at,
        client:client_profiles(id, full_name, company_name)
      `)
      .or(`freelancer_id.eq.${freelancer.id},freelancer_id.eq.${freelancer.user_id}`)
      .order("created_at", { ascending: false }),
    adminClient
      .from("admin_audit_logs")
      .select("*, admin:users!admin_audit_logs_admin_id_fkey(email)")
      .or(`resource_id.eq.${freelancer.user_id},resource_id.eq.${freelancer.id}`)
      .order("created_at", { ascending: false }),
    adminClient
      .from("withdrawal_requests")
      .select("*")
      .eq("freelancer_id", freelancer.id)
      .order("created_at", { ascending: false }),
    adminClient
      .from("work_experience")
      .select("*")
      .eq("freelancer_id", freelancer.id)
      .order("created_at", { ascending: true }),
    adminClient
      .from("education")
      .select("*")
      .eq("freelancer_id", freelancer.id)
      .order("created_at", { ascending: true }),
    adminClient
      .from("portfolios")
      .select("*")
      .eq("freelancer_id", freelancer.id)
      .order("created_at", { ascending: true }),
    adminClient
      .from("proposals")
      .select("id, proposed_rate, currency, status, created_at, project:projects(id, title, status)")
      .eq("freelancer_id", freelancer.id)
      .order("created_at", { ascending: false })
      .limit(30),
    adminClient
      .from("wallets")
      .select("*")
      .eq("user_id", freelancer.user_id)
      .maybeSingle(),
    adminClient
      .from("reviews")
      .select("id, rating, title, comment, is_public, created_at, contract:contracts(id, title)")
      .or(`reviewer_id.eq.${freelancer.user_id},reviewee_id.eq.${freelancer.user_id}`)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const verificationDocument = await resolveSignedVerificationDoc(
    adminClient,
    "freelancer",
    freelancer.user_id
  );

  const contracts = contractsRes.data || [];
  const contractIds = contracts.map((c: any) => c.id);
  const withdrawals = withdrawalsRes.data || [];

  // Fetch milestones and related financial transactions across freelancer contracts and account
  let txQuery = adminClient
    .from("transactions")
    .select("*")
    .order("created_at", { ascending: false });

  if (contractIds.length > 0) {
    txQuery = txQuery.or(
      `to_user_id.eq.${freelancer.user_id},to_user_id.eq.${freelancer.id},from_user_id.eq.${freelancer.user_id},contract_id.in.(${contractIds.join(",")})`
    );
  } else {
    txQuery = txQuery.or(
      `to_user_id.eq.${freelancer.user_id},to_user_id.eq.${freelancer.id},from_user_id.eq.${freelancer.user_id}`
    );
  }

  const [milestonesRes, transactionsRes] = await Promise.all([
    contractIds.length > 0
      ? adminClient
          .from("milestones")
          .select("*")
          .in("contract_id", contractIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    txQuery,
  ]);

  const milestones = milestonesRes.data || [];
  const transactions = transactionsRes.data || [];

  // Financial reconciliation:
  // WEYVORA Platform Accounting Rules:
  // - Client funds milestone settlement into platform custody.
  // - Platform retains a 5% commission fee.
  // - Freelancer earns 95% net take-home pay upon milestone approval.
  // - Withdrawable funds = Net Take-Home Earnings less completed/pending withdrawals.
  const approvedMilestones = milestones.filter((m: any) => m.status === "approved");
  const submittedMilestones = milestones.filter((m: any) => m.status === "submitted");

  const grossApproved = approvedMilestones.reduce(
    (sum: number, m: any) => sum + Number(m.amount || 0),
    0
  );
  const platformFee = grossApproved * 0.05;
  const netSettledEarnings = grossApproved * 0.95;

  const grossEscrowPending = submittedMilestones.reduce(
    (sum: number, m: any) => sum + Number(m.amount || 0),
    0
  );
  const netEscrowPending = grossEscrowPending * 0.95;

  // Withdrawals reconciliation
  const completedWithdrawals = withdrawals.filter(
    (w: any) => w.status === "completed" || w.status === "approved" || w.status === "paid"
  );
  const totalWithdrawn = completedWithdrawals.reduce(
    (sum: number, w: any) => sum + Number(w.amount || 0),
    0
  );

  const pendingWithdrawals = withdrawals.filter(
    (w: any) => w.status === "pending" || w.status === "processing"
  );
  const totalPendingWithdrawals = pendingWithdrawals.reduce(
    (sum: number, w: any) => sum + Number(w.amount || 0),
    0
  );

  const calculatedAvailableBalance = Math.max(0, netSettledEarnings - totalWithdrawn - totalPendingWithdrawals);

  let totalEarned = Number(freelancer.total_earned || 0);
  let availableBalance = Number(freelancer.available_balance || 0);

  // If profile stored balance is zero or uninitialized but approved milestones exist, heal profile record
  if (totalEarned === 0 && netSettledEarnings > 0) {
    totalEarned = netSettledEarnings;
    availableBalance = calculatedAvailableBalance;

    await adminClient
      .from("freelancer_profiles")
      .update({
        total_earned: netSettledEarnings,
        available_balance: calculatedAvailableBalance,
        updated_at: new Date().toISOString(),
      })
      .eq("id", freelancer.id);

    freelancer.total_earned = netSettledEarnings;
    freelancer.available_balance = calculatedAvailableBalance;
  } else if (totalEarned === 0) {
    // If no approved milestones exist, verify available balance reflects genuine withdrawable funds
    totalEarned = 0;
    availableBalance = Math.max(0, Number(freelancer.available_balance || 0));
  }

  // Group contracts by status
  const activeContracts = contracts.filter((c: any) => c.status === "active");
  const completedContracts = contracts.filter((c: any) => c.status === "completed");
  const disputedContracts = contracts.filter((c: any) => c.status === "disputed");
  const cancelledContracts = contracts.filter((c: any) => c.status === "cancelled");
  const totalContractValue = contracts.reduce((sum: number, c: any) => sum + Number(c.total_amount || 0), 0);

  return {
    freelancer,
    verificationDocument,
    experiences: experiencesRes.data || [],
    education: educationRes.data || [],
    portfolio: portfoliosRes.data || [],
    proposals: proposalsRes.data || [],
    wallet: walletRes.data || null,
    reviews: reviewsRes.data || [],
    skills: skillsRes.data || [],
    certificates: certificatesRes.data || [],
    assessmentAttempts: attemptsRes.data || [],
    contracts,
    milestones,
    transactions,
    withdrawals,
    financialSummary: {
      totalEarned,
      grossApproved,
      platformFee,
      netSettledEarnings,
      availableBalance,
      totalWithdrawn,
      totalPendingWithdrawals,
      grossEscrowPending,
      netEscrowPending,
      totalContractsCount: contracts.length,
      activeContractsCount: activeContracts.length,
      completedContractsCount: completedContracts.length,
      disputedContractsCount: disputedContracts.length,
      cancelledContractsCount: cancelledContracts.length,
      totalContractValue,
    },
    categorizedContracts: {
      active: activeContracts,
      completed: completedContracts,
      disputed: disputedContracts,
      cancelled: cancelledContracts,
    },
    auditLogs: auditRes.data || [],
  };
}

export async function updateFreelancerAccountStatus(
  userId: string,
  newStatus: "active" | "suspended" | "banned",
  reason: string
) {
  const session = await requireAdminPermission("users:suspend");
  const adminClient = (await createAdminClient()) as any;

  if (!reason || reason.trim().length < 5) {
    throw new Error("Audit compliance requires a reason of at least 5 characters.");
  }

  const { data: userBefore } = await adminClient
    .from("users")
    .select("id, email, profile_status, is_active")
    .eq("id", userId)
    .single();

  if (!userBefore) throw new Error("Target user account not found");

  const { data: updated, error } = await adminClient
    .from("users")
    .update({
      profile_status: newStatus,
      is_active: newStatus === "active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  let emailDelivery: EmailSendResult | null = null;
  if (newStatus === "active" && userBefore.profile_status !== "active" && userBefore.email) {
    emailDelivery = await sendAccountVerificationDecisionEmail({
      toEmail: userBefore.email,
      recipientName: userBefore.email.split("@")[0] || "Freelancer",
      role: "freelancer",
      decision: "verified",
      notes: reason,
      dashboardPath: "/dashboard/freelancer",
    });
  }

  await logAdminAction({
    adminId: session.userId,
    action: `FREELANCER_STATUS_CHANGE:${newStatus.toUpperCase()}`,
    resourceType: "user",
    resourceId: userId,
    oldValues: { profile_status: userBefore.profile_status, is_active: userBefore.is_active },
    newValues: { profile_status: newStatus, is_active: newStatus === "active" },
    notes: reason,
  });

  revalidatePath("/super-admin/freelancers");
  revalidatePath("/super-admin/accounts");
  return { success: true, updated, emailDelivery };
}

export async function verifyFreelancerIdentityStatus(
  profileId: string,
  newStatus: "verified" | "rejected" | "pending" | "unverified",
  notes: string
) {
  const session = await requireAdminPermission("verifications:decide");
  const adminClient = (await createAdminClient()) as any;

  const { data: before } = await adminClient
    .from("freelancer_profiles")
    .select("id, user_id, full_name, identity_verification_status")
    .eq("id", profileId)
    .single();

  if (!before) throw new Error("Freelancer profile not found");

  const updates: any = {
    identity_verification_status: newStatus,
    identity_verified_at: newStatus === "verified" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error } = await adminClient
    .from("freelancer_profiles")
    .update(updates)
    .eq("id", profileId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Sync user account activation when Super Admin approves freelancer KYC
  if (newStatus === "verified" && before.user_id) {
    await adminClient
      .from("users")
      .update({
        profile_status: "active",
        is_active: true,
        is_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", before.user_id);

    try {
      await adminClient.from("notifications").insert({
        user_id: before.user_id,
        type: "new_message",
        title: "Freelancer Account Approved & Activated",
        message: "Your identity verification was approved by Super Admin. Your WEYVORA freelancer workspace is now unlocked.",
        action_url: "/dashboard/freelancer",
        is_read: false,
      });
    } catch {
      // Non-blocking notification
    }
  }

  let emailDelivery: EmailSendResult | null = null;
  if ((newStatus === "verified" || newStatus === "rejected") && before.user_id) {
    const { data: targetUser } = await adminClient
      .from("users")
      .select("email")
      .eq("id", before.user_id)
      .maybeSingle();

    if (targetUser?.email) {
      emailDelivery = await sendAccountVerificationDecisionEmail({
        toEmail: targetUser.email,
        recipientName: before.full_name || targetUser.email.split("@")[0] || "Freelancer",
        role: "freelancer",
        decision: newStatus,
        notes,
        dashboardPath: "/dashboard/freelancer",
      });
    }
  }

  await logAdminAction({
    adminId: session.userId,
    action: `VERIFY_FREELANCER_IDENTITY:${newStatus.toUpperCase()}`,
    resourceType: "freelancer_profile",
    resourceId: profileId,
    oldValues: { identity_verification_status: before.identity_verification_status },
    newValues: { ...updates, emailDelivery },
    notes: notes || `Identity verification updated to ${newStatus}`,
  });

  revalidatePath("/super-admin/freelancers");
  revalidatePath("/super-admin/verifications");
  revalidatePath("/super-admin");
  revalidatePath("/dashboard/freelancer");
  revalidatePath("/pending-review");
  return { success: true, updated, emailDelivery };
}

// ==========================================
// 4. ACCOUNT CONTROL CENTER
// ==========================================

export async function applyAccountControlAction(
  userId: string,
  action: "suspend" | "ban" | "reactivate" | "approve_activate" | "freeze_payouts" | "unfreeze_payouts",
  reason: string
) {
  const session = await requireAdminPermission("users:suspend");
  const adminClient = (await createAdminClient()) as any;

  if (!reason || reason.trim().length < 5) {
    throw new Error("Audit compliance requires a reason of at least 5 characters.");
  }

  const { data: userBefore } = await adminClient
    .from("users")
    .select("id, email, role, profile_status, is_active")
    .eq("id", userId)
    .single();

  if (!userBefore) throw new Error("Target user account not found");

  let updatePayload: any = {};
  if (action === "suspend") {
    updatePayload = { profile_status: "suspended", is_active: false };
  } else if (action === "ban") {
    updatePayload = { profile_status: "banned", is_active: false };
  } else if (action === "reactivate" || action === "approve_activate") {
    updatePayload = { profile_status: "active", is_active: true, is_verified: true };
  } else if (action === "freeze_payouts" || action === "unfreeze_payouts") {
    // Record payout freeze flag in platform_settings
    const settingKey = `restriction:payout_freeze:${userId}`;
    const freezePayload = {
      isFrozen: action === "freeze_payouts",
      reason,
      appliedBy: session.userId,
      appliedAt: new Date().toISOString(),
    };

    await adminClient
      .from("platform_settings")
      .upsert({
        key: settingKey,
        value: action === "freeze_payouts" ? "frozen" : "unfrozen",
        value_json: freezePayload,
        description: `Payout freeze restriction for user ${userId}`,
        updated_by: session.userId,
        updated_at: new Date().toISOString(),
      });
  }

  if (Object.keys(updatePayload).length > 0) {
    updatePayload.updated_at = new Date().toISOString();
    const { error: updateErr } = await adminClient
      .from("users")
      .update(updatePayload)
      .eq("id", userId);

    if (updateErr) throw new Error(updateErr.message);
  }

  let emailDelivery: EmailSendResult | null = null;

  if (action === "reactivate" || action === "approve_activate") {
    const nowIso = new Date().toISOString();
    let recipientName = userBefore.email?.split("@")[0] || "Member";

    if (userBefore.role === "client") {
      const { data: cp } = await adminClient
        .from("client_profiles")
        .select("id, full_name, company_name")
        .eq("user_id", userId)
        .maybeSingle();

      if (cp) {
        recipientName = cp.company_name || cp.full_name || recipientName;
        await adminClient
          .from("client_profiles")
          .update({
            business_verification_status: "verified",
            business_verified_at: nowIso,
            is_verified: true,
            updated_at: nowIso,
          })
          .eq("id", cp.id);
      }
    } else if (userBefore.role === "freelancer") {
      const { data: fp } = await adminClient
        .from("freelancer_profiles")
        .select("id, full_name")
        .eq("user_id", userId)
        .maybeSingle();

      if (fp) {
        recipientName = fp.full_name || recipientName;
        await adminClient
          .from("freelancer_profiles")
          .update({
            identity_verification_status: "verified",
            identity_verified_at: nowIso,
            updated_at: nowIso,
          })
          .eq("id", fp.id);
      }
    }

    const wasPendingOrRestricted = userBefore.profile_status !== "active" || action === "approve_activate";
    if (wasPendingOrRestricted && (userBefore.role === "client" || userBefore.role === "freelancer")) {
      const roleTarget: "client" | "freelancer" = userBefore.role === "client" ? "client" : "freelancer";
      const dashboardPath = roleTarget === "client" ? "/dashboard/client" : "/dashboard/freelancer";

      try {
        await adminClient.from("notifications").insert({
          user_id: userId,
          type: "new_message",
          title: `${roleTarget === "client" ? "Client" : "Freelancer"} Account Approved & Activated`,
          message: "Your WEYVORA account has been approved by a Super Administrator and your workspace is now unlocked.",
          action_url: dashboardPath,
          is_read: false,
        });
      } catch {
        // Non-blocking notification
      }

      if (userBefore.email) {
        emailDelivery = await sendAccountVerificationDecisionEmail({
          toEmail: userBefore.email,
          recipientName,
          role: roleTarget,
          decision: "verified",
          notes: reason,
          dashboardPath,
        });
      }
    }
  }

  await logAdminAction({
    adminId: session.userId,
    action: `ACCOUNT_CONTROL:${action.toUpperCase()}`,
    resourceType: "user",
    resourceId: userId,
    oldValues: userBefore,
    newValues: { action, updatePayload, emailDelivery },
    notes: reason,
  });

  revalidatePath("/super-admin/accounts");
  revalidatePath("/super-admin/clients");
  revalidatePath("/super-admin/freelancers");
  revalidatePath("/super-admin/verifications");
  revalidatePath("/super-admin");
  revalidatePath("/pending-review");
  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/freelancer");
  return { success: true, emailDelivery };
}

// ==========================================
// 5. PROJECTS & SERVICES MODERATION
// ==========================================

export async function getAdminProjectsList(options?: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  await requireAdminPermission("projects:read");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("projects")
    .select(
      `
      id,
      client_id,
      title,
      description,
      project_type,
      budget_min,
      budget_max,
      currency,
      status,
      visibility,
      is_featured,
      proposal_count,
      created_at,
      client:client_profiles!projects_client_id_fkey(id, full_name, company_name)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (options?.search) {
    query = query.or(`title.ilike.%${options.search}%,description.ilike.%${options.search}%`);
  }

  if (options?.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminProjectsList error:", error);
    return { projects: [], total: 0, page, limit, totalPages: 0 };
  }

  return {
    projects: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function moderateAdminProject(
  projectId: string,
  updates: { status?: string; is_featured?: boolean; visibility?: string },
  reason: string
) {
  const session = await requireAdminPermission("projects:moderate");
  const adminClient = (await createAdminClient()) as any;

  if (!reason || reason.trim().length < 5) {
    throw new Error("Audit compliance requires a reason of at least 5 characters.");
  }

  const { data: before } = await adminClient
    .from("projects")
    .select("id, status, is_featured, visibility")
    .eq("id", projectId)
    .single();

  if (!before) throw new Error("Project not found");

  const payload: any = { ...updates, updated_at: new Date().toISOString() };
  const { data: updated, error } = await adminClient
    .from("projects")
    .update(payload)
    .eq("id", projectId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction({
    adminId: session.userId,
    action: "MODERATE_PROJECT",
    resourceType: "project",
    resourceId: projectId,
    oldValues: before,
    newValues: updates,
    notes: reason,
  });

  revalidatePath("/super-admin/projects");
  return { success: true, updated };
}

// ==========================================
// 6. CONTRACTS & MILESTONES
// ==========================================

export async function getAdminContractsList(options?: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  await requireAdminPermission("contracts:read");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("contracts")
    .select(
      `
      id,
      project_id,
      client_id,
      freelancer_id,
      title,
      project_type,
      total_amount,
      currency,
      platform_commission_amount,
      platform_commission_rate,
      freelancer_amount,
      status,
      start_date,
      end_date,
      created_at,
      client:client_profiles(id, full_name, company_name),
      freelancer:freelancer_profiles(id, full_name)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (options?.search) {
    query = query.ilike("title", `%${options.search}%`);
  }

  if (options?.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminContractsList error:", error);
    return { contracts: [], total: 0, page, limit, totalPages: 0 };
  }

  return {
    contracts: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function getAdminContractDetails(contractId: string) {
  await requireAdminPermission("contracts:read");
  const adminClient = (await createAdminClient()) as any;

  const { data: contract, error: cErr } = await adminClient
    .from("contracts")
    .select(
      `
      *,
      project:projects(id, title, status, description, budget_min, budget_max, currency),
      client:client_profiles(id, user_id, full_name, company_name, avatar_url, country, industry, is_verified, business_verification_status, user:users!client_profiles_user_id_fkey(email, profile_status)),
      freelancer:freelancer_profiles(id, user_id, full_name, avatar_url, country, professional_headline, hourly_rate, is_featured, identity_verification_status, user:users!freelancer_profiles_user_id_fkey(email, profile_status))
    `
    )
    .eq("id", contractId)
    .single();

  if (cErr || !contract) throw new Error("Contract record not found");

  const [milestonesRes, transactionsRes, auditLogsRes] = await Promise.all([
    adminClient
      .from("milestones")
      .select("*")
      .eq("contract_id", contractId)
      .order("display_order", { ascending: true }),
    adminClient
      .from("transactions")
      .select("*")
      .eq("contract_id", contractId)
      .order("created_at", { ascending: false }),
    adminClient
      .from("admin_audit_logs")
      .select("*, admin:users!admin_audit_logs_admin_id_fkey(email)")
      .eq("resource_id", contractId)
      .order("created_at", { ascending: false }),
  ]);

  const milestones = milestonesRes.data || [];
  const transactions = transactionsRes.data || [];

  const completedMilestones = milestones.filter(
    (m: any) => m.status === "approved" || m.status === "released"
  );
  const activeEscrowMilestones = milestones.filter(
    (m: any) => m.status === "funded" || m.status === "submitted"
  );

  const completedPayouts = completedMilestones.reduce(
    (acc: number, m: any) => acc + Number(m.amount || 0),
    0
  );
  const activeEscrow = activeEscrowMilestones.reduce(
    (acc: number, m: any) => acc + Number(m.amount || 0),
    0
  );

  return {
    contract,
    milestones,
    transactions,
    auditLogs: auditLogsRes.data || [],
    financialBreakdown: {
      totalAmount: Number(contract.total_amount || 0),
      platformCommission: Number(contract.platform_commission_amount || 0),
      commissionRate: Number(contract.platform_commission_rate || 0.05),
      freelancerAmount: Number(contract.freelancer_amount || (Number(contract.total_amount || 0) - Number(contract.platform_commission_amount || 0))),
      completedPayouts,
      activeEscrow,
      currency: contract.currency || "USD",
    },
  };
}

// ==========================================
// 7. FINANCIAL CONTROL CENTER
// ==========================================

export async function getAdminFinanceOverview() {
  await requireAdminPermission("finance:read");
  const adminClient = (await createAdminClient()) as any;

  const [txRes, contractsRes, milestonesRes, withdrawalsRes, ledgerRes, settingsRes] = await Promise.all([
    adminClient.from("transactions").select("id, amount, type, status, created_at"),
    adminClient.from("contracts").select("id, status, total_amount, platform_commission_amount"),
    adminClient.from("milestones").select("id, amount, status"),
    adminClient.from("withdrawal_requests").select("id, amount, status, created_at"),
    adminClient.from("ledger_entries").select("id, entry_type, amount, balance_after"),
    adminClient
      .from("platform_settings")
      .select("key, value")
      .in("key", ["payment_enabled", "payment_collection_enabled"]),
  ]);

  const txs = txRes.data || [];
  const contracts = contractsRes.data || [];
  const milestones = milestonesRes.data || [];
  const withdrawals = withdrawalsRes.data || [];
  const ledger = ledgerRes.data || [];
  const settings = settingsRes.data || [];

  const paymentsLive =
    settings.some(
      (s: any) =>
        (s.key === "payment_collection_enabled" || s.key === "payment_enabled") &&
        s.value === "true"
    ) || process.env.PAYMENT_PROVIDER_ENABLED === "true";

  const completedTxs = txs.filter((t: any) => t.status === "completed");
  const grossVolume = completedTxs.reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);

  const totalCommission = contracts.reduce(
    (sum: number, c: any) => sum + Number(c.platform_commission_amount || 0),
    0
  );

  // Escrow reflects actual funded/submitted milestone commitments
  const activeMilestones = milestones.filter(
    (m: any) => m.status === "submitted" || m.status === "funded"
  );
  const activeEscrow = activeMilestones.reduce((sum: number, m: any) => sum + Number(m.amount || 0), 0);

  const pendingWithdrawals = withdrawals.filter((w: any) => w.status === "pending" || w.status === "under_review");
  const pendingWithdrawalAmount = pendingWithdrawals.reduce(
    (sum: number, w: any) => sum + Number(w.amount || 0),
    0
  );

  return {
    grossVolume,
    totalCommission,
    activeEscrow,
    totalTransactions: txs.length,
    completedTransactions: completedTxs.length,
    pendingWithdrawalsCount: pendingWithdrawals.length,
    pendingWithdrawalAmount,
    totalLedgerEntries: ledger.length,
    isSandbox: !paymentsLive,
  };
}

export async function getAdminTransactionsList(options?: {
  page?: number;
  limit?: number;
  type?: string;
  status?: string;
  search?: string;
}) {
  await requireAdminPermission("finance:read");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("transactions")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (options?.type && options.type !== "all") {
    query = query.eq("type", options.type);
  }

  if (options?.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }

  if (options?.search) {
    query = query.or(`reference_id.ilike.%${options.search}%,description.ilike.%${options.search}%`);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminTransactionsList error:", error);
    return { transactions: [], total: 0, page, limit, totalPages: 0 };
  }

  return {
    transactions: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function getAdminWithdrawalRequests(options?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  await requireAdminPermission("finance:withdrawals");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("withdrawal_requests")
    .select(
      `
      *,
      freelancer:freelancer_profiles!withdrawal_requests_freelancer_id_fkey(id, full_name, user_id)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (options?.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminWithdrawalRequests error:", error);
    return { withdrawals: [], total: 0, page, limit, totalPages: 0 };
  }

  return {
    withdrawals: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function processAdminWithdrawal(
  withdrawalId: string,
  action: "approved" | "rejected" | "under_review" | "completed",
  notes: string
) {
  const session = await requireAdminPermission("finance:withdrawals");
  const { WithdrawalService, isWalletEnabled, WALLET_DISABLED_ERROR } = await import("@/lib/financial");
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }

  const { data: before } = await ((await createAdminClient()) as any)
    .from("withdrawal_requests")
    .select("*, freelancer:freelancer_profiles(id, user_id, available_balance)")
    .eq("id", withdrawalId)
    .single();

  if (!before) throw new Error("Withdrawal request not found");

  const result = await WithdrawalService.processWithdrawalDecision(
    withdrawalId,
    action,
    notes,
    session.userId
  );

  await logAdminAction({
    adminId: session.userId,
    action: `PROCESS_WITHDRAWAL:${action.toUpperCase()}`,
    resourceType: "withdrawal_request",
    resourceId: withdrawalId,
    oldValues: { status: before.status, admin_notes: before.admin_notes },
    newValues: { status: action, notes },
    notes,
  });

  revalidatePath("/super-admin/finance");
  return { success: true, updated: result };
}

export async function getAdminReconciliationReport(currency: string = "INR") {
  await requireAdminPermission("finance:read");
  const { ReconciliationService, validateCurrency } = await import("@/lib/financial");
  const validatedCurrency = validateCurrency(currency);
  const report = await ReconciliationService.generateReconciliationReport(validatedCurrency);
  return { success: true, report };
}

export async function getAdminWalletsDirectory(page: number = 1, limit: number = 25) {
  await requireAdminPermission("finance:read");
  const adminClient = (await createAdminClient()) as any;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let wallets: any[] = [];
  let total = 0;

  try {
    const { data, count, error } = await adminClient
      .from("wallets")
      .select("*, user:users(id, email, role)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (!error && data) {
      wallets = data;
      total = count || 0;
    }
  } catch {
    // ignore
  }

  // If wallets table is empty, synthesize directory from users and profiles
  if (wallets.length === 0) {
    const { data: users = [], count: uCount } = await adminClient
      .from("users")
      .select("id, email, role, freelancer_profiles(available_balance, total_earned), client_profiles(total_spent)")
      .order("created_at", { ascending: false })
      .range(from, to);

    total = uCount || 0;
    wallets = (users || []).map((u: any) => {
      const fl = Array.isArray(u.freelancer_profiles) ? u.freelancer_profiles[0] : u.freelancer_profiles;
      const cl = Array.isArray(u.client_profiles) ? u.client_profiles[0] : u.client_profiles;
      return {
        id: `synth-${u.id.slice(0, 8)}`,
        user_id: u.id,
        user: { id: u.id, email: u.email, role: u.role },
        wallet_type: u.role === "freelancer" ? "freelancer" : "client",
        currency: "INR",
        available_balance: fl ? Number(fl.available_balance || 0) : 0,
        total_earned: fl ? Number(fl.total_earned || 0) : 0,
        total_spent: cl ? Number(cl.total_spent || 0) : 0,
        is_frozen: false,
      };
    });
  }

  return {
    wallets,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function freezeUserWallet(userId: string, reason: string) {
  const session = await requireAdminPermission("finance:withdrawals");
  const { setWalletFreezeState, isWalletEnabled, WALLET_DISABLED_ERROR } = await import("@/lib/financial");
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }
  await setWalletFreezeState(userId, true, reason, session.userId);
  revalidatePath("/super-admin/finance");
  return { success: true };
}

export async function unfreezeUserWallet(userId: string) {
  const session = await requireAdminPermission("finance:withdrawals");
  const { setWalletFreezeState, isWalletEnabled, WALLET_DISABLED_ERROR } = await import("@/lib/financial");
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }
  await setWalletFreezeState(userId, false, "Administrative unfreeze", session.userId);
  revalidatePath("/super-admin/finance");
  return { success: true };
}

export async function processAdminRefund(milestoneId: string, clientId: string, reason: string) {
  const session = await requireAdminPermission("finance:withdrawals");
  const { RefundService, isWalletEnabled, WALLET_DISABLED_ERROR } = await import("@/lib/financial");
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }
  const refund = await RefundService.refundMilestoneFunds({
    milestoneId,
    clientId,
    reason,
    adminId: session.userId,
  });

  await logAdminAction({
    adminId: session.userId,
    action: "PROCESS_REFUND",
    resourceType: "milestone",
    resourceId: milestoneId,
    newValues: refund,
    notes: reason,
  });

  revalidatePath("/super-admin/finance");
  return { success: true, refund };
}

export async function getAdminPaymentRequests(filters: {
  status?: string;
  limit?: number;
  offset?: number;
} = {}) {
  await requireAdminPermission("finance:read");
  const { PaymentVerificationService } = await import("@/lib/financial");
  return await PaymentVerificationService.getPaymentRequests(filters);
}

export async function reviewAdminPaymentVerification(
  orderReference: string,
  action: "approve" | "reject",
  adminNotes: string
) {
  const session = await requireAdminPermission("finance:withdrawals");
  const { PaymentVerificationService, isWalletEnabled, WALLET_DISABLED_ERROR } = await import("@/lib/financial");
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }

  const result = await PaymentVerificationService.reviewPayment({
    orderReference,
    action,
    adminNotes,
    adminId: session.userId,
  });

  await logAdminAction({
    adminId: session.userId,
    action: `MANUAL_PAYMENT_${action.toUpperCase()}`,
    resourceType: "payment_order",
    resourceId: orderReference,
    newValues: result,
    notes: adminNotes,
  });

  revalidatePath("/super-admin/finance");
  revalidatePath("/dashboard/client/billing");
  return result;
}

export async function refundAdminDepositOrder(orderReference: string, reason: string) {
  const session = await requireAdminPermission("finance:withdrawals");
  const { PaymentVerificationService, isWalletEnabled, WALLET_DISABLED_ERROR } = await import("@/lib/financial");
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }

  const result = await PaymentVerificationService.refundDeposit(
    orderReference,
    reason,
    session.userId
  );

  await logAdminAction({
    adminId: session.userId,
    action: "REFUND_DEPOSIT_ORDER",
    resourceType: "payment_order",
    resourceId: orderReference,
    newValues: result,
    notes: reason,
  });

  revalidatePath("/super-admin/finance");
  revalidatePath("/dashboard/client/billing");
  return result;
}

export async function getAdminFinancialSettings() {
  await requireAdminPermission("finance:read");
  const adminClient = (await createAdminClient()) as any;

  const { data: settings = [] } = await adminClient
    .from("platform_settings")
    .select("key, value, value_json, description")
    .like("key", "financial:%");

  const config: Record<string, any> = {
    depositFeePercentage: 5.0,
    depositFeeRefundable: false,
    manualUpiId: "weyvora@icici",
    manualUpiName: "WEYVORA Escrow (KrissDevHub Technologies)",
    manualUpiQrUrl: "",
    minDepositAmount: 100,
    maxDepositAmount: 500000,
    paymentCollectionEnabled: false,
    activePaymentProvider: "manual_upi",
  };

  (settings || []).forEach((s: any) => {
    if (s.key === "financial:deposit_fee_percentage") config.depositFeePercentage = Number(s.value) || 5.0;
    if (s.key === "financial:deposit_fee_refundable") config.depositFeeRefundable = s.value === "true";
    if (s.key === "financial:manual_upi_id") config.manualUpiId = s.value;
    if (s.key === "financial:manual_upi_name") config.manualUpiName = s.value;
    if (s.key === "financial:manual_upi_qr_url") config.manualUpiQrUrl = s.value;
    if (s.key === "financial:min_deposit_amount") config.minDepositAmount = Number(s.value) || 100;
    if (s.key === "financial:max_deposit_amount") config.maxDepositAmount = Number(s.value) || 500000;
    if (s.key === "financial:payment_collection_enabled") config.paymentCollectionEnabled = s.value === "true";
    if (s.key === "financial:active_payment_provider") config.activePaymentProvider = s.value;
  });

  return config;
}

export async function updateAdminFinancialSettings(settings: {
  depositFeePercentage?: number;
  depositFeeRefundable?: boolean;
  manualUpiId?: string;
  manualUpiName?: string;
  manualUpiQrUrl?: string;
  minDepositAmount?: number;
  maxDepositAmount?: number;
  paymentCollectionEnabled?: boolean;
  activePaymentProvider?: string;
}) {
  const session = await requireAdminPermission("settings:manage");
  const adminClient = (await createAdminClient()) as any;

  const updates: Array<{ key: string; value: string; description: string }> = [];

  if (settings.depositFeePercentage !== undefined) {
    updates.push({
      key: "financial:deposit_fee_percentage",
      value: String(settings.depositFeePercentage),
      description: "Platform fee percentage deducted on wallet deposit credit (default 5%)",
    });
  }
  if (settings.depositFeeRefundable !== undefined) {
    updates.push({
      key: "financial:deposit_fee_refundable",
      value: settings.depositFeeRefundable ? "true" : "false",
      description: "Whether the 5% platform deposit fee is refunded on top-up cancellation",
    });
  }
  if (settings.manualUpiId !== undefined) {
    updates.push({
      key: "financial:manual_upi_id",
      value: settings.manualUpiId.trim(),
      description: "Admin configured official WEYVORA VPA / UPI ID",
    });
  }
  if (settings.manualUpiName !== undefined) {
    updates.push({
      key: "financial:manual_upi_name",
      value: settings.manualUpiName.trim(),
      description: "Admin configured merchant display name for UPI intent",
    });
  }
  if (settings.manualUpiQrUrl !== undefined) {
    updates.push({
      key: "financial:manual_upi_qr_url",
      value: settings.manualUpiQrUrl.trim(),
      description: "Admin configured UPI QR Code image URL",
    });
  }
  if (settings.minDepositAmount !== undefined) {
    updates.push({
      key: "financial:min_deposit_amount",
      value: String(settings.minDepositAmount),
      description: "Minimum allowed client wallet top-up amount",
    });
  }
  if (settings.maxDepositAmount !== undefined) {
    updates.push({
      key: "financial:max_deposit_amount",
      value: String(settings.maxDepositAmount),
      description: "Maximum allowed client wallet top-up amount",
    });
  }
  if (settings.paymentCollectionEnabled !== undefined) {
    const { isWalletEnabled, WALLET_DISABLED_ERROR } = await import("@/lib/financial");
    if (settings.paymentCollectionEnabled && !isWalletEnabled()) {
      throw new Error(WALLET_DISABLED_ERROR);
    }
    updates.push({
      key: "financial:payment_collection_enabled",
      value: settings.paymentCollectionEnabled ? "true" : "false",
      description: "Enables live stored-value fund collection and wallet crediting",
    });
  }
  if (settings.activePaymentProvider !== undefined) {
    updates.push({
      key: "financial:active_payment_provider",
      value: settings.activePaymentProvider,
      description: "Active platform payment provider (manual_upi or razorpay)",
    });
  }

  for (const u of updates) {
    await adminClient.from("platform_settings").upsert({
      key: u.key,
      value: u.value,
      description: u.description,
      updated_by: session.userId,
      updated_at: new Date().toISOString(),
    });
  }

  await logAdminAction({
    adminId: session.userId,
    action: "UPDATE_FINANCIAL_SETTINGS",
    resourceType: "platform_settings",
    resourceId: "financial_config",
    newValues: settings,
    notes: "Updated financial platform settings and fee policies",
  });

  revalidatePath("/super-admin/finance");
  revalidatePath("/dashboard/client/billing");
  return { success: true };
}

// ==========================================
// 8. REVIEWS & REPUTATION PROTECTION
// STRICT: REVIEWS CAN NEVER BE DELETED BY ANY CLIENT/FREELANCER.
// ONLY SUPER_ADMIN CAN MODERATE VISIBILITY WITH FULL AUDIT HISTORY PRESERVED.
// ==========================================

export async function getAdminReviewsList(options?: {
  page?: number;
  limit?: number;
  rating?: number;
  isPublic?: boolean;
  search?: string;
}) {
  await requireAdminPermission("reviews:read");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("reviews")
    .select(
      `
      id,
      contract_id,
      reviewer_id,
      reviewee_id,
      rating,
      title,
      comment,
      is_public,
      created_at,
      reviewer:users!reviews_reviewer_id_fkey(id, email, role),
      reviewee:users!reviews_reviewee_id_fkey(id, email, role),
      contract:contracts!reviews_contract_id_fkey(id, title)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (typeof options?.isPublic === "boolean") {
    query = query.eq("is_public", options.isPublic);
  }

  if (options?.rating) {
    query = query.eq("rating", options.rating);
  }

  if (options?.search) {
    query = query.or(`title.ilike.%${options.search}%,comment.ilike.%${options.search}%`);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminReviewsList error:", error);
    return { reviews: [], total: 0, page, limit, totalPages: 0 };
  }

  return {
    reviews: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function moderateAdminReview(
  reviewId: string,
  action: "hide" | "restore",
  reason: string
) {
  // STRICT: ONLY Super Admin can moderate reviews
  const session = await requireSuperAdmin();
  const adminClient = (await createAdminClient()) as any;

  if (!reason || reason.trim().length < 10) {
    throw new Error(
      "Reputation Integrity Policy Violation: A formal justification reason (minimum 10 characters) is legally required to alter public review visibility."
    );
  }

  const { data: before } = await adminClient
    .from("reviews")
    .select("*")
    .eq("id", reviewId)
    .single();

  if (!before) throw new Error("Review not found in database");

  const newIsPublic = action === "restore";

  // UPDATE ONLY is_public — THE REVIEW RECORD IS PERMANENTLY PRESERVED AND CANNOT BE ERASED
  const { data: updated, error } = await adminClient
    .from("reviews")
    .update({
      is_public: newIsPublic,
    })
    .eq("id", reviewId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Record moderation metadata in platform_settings for compliance history
  const historyKey = `review_moderation_log:${reviewId}:${Date.now()}`;
  await adminClient.from("platform_settings").insert({
    key: historyKey,
    value: action,
    value_json: {
      reviewId,
      action,
      reason,
      moderatedBy: session.userId,
      moderatorEmail: session.email,
      timestamp: new Date().toISOString(),
      previousIsPublic: before.is_public,
      newIsPublic,
    },
    description: `Audit history for review moderation ${reviewId}`,
    updated_by: session.userId,
  });

  // Immutable audit log
  await logAdminAction({
    adminId: session.userId,
    action: `REVIEW_MODERATION:${action.toUpperCase()}`,
    resourceType: "review",
    resourceId: reviewId,
    oldValues: { is_public: before.is_public, rating: before.rating, comment: before.comment },
    newValues: { is_public: newIsPublic },
    notes: `[SUPER ADMIN MODERATION] Action: ${action}. Reason: ${reason}`,
  });

  revalidatePath("/super-admin/reviews");
  return { success: true, updated };
}

// ==========================================
// 9. DISPUTE MEDIATION
// ==========================================

export async function getAdminDisputesList(options?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  await requireAdminPermission("disputes:read");
  const adminClient = (await createAdminClient()) as any;

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  let query = adminClient
    .from("disputes")
    .select(
      `
      id,
      contract_id,
      milestone_id,
      raised_by,
      against_user,
      reason,
      description,
      status,
      resolution,
      created_at,
      raised_by_user:users!disputes_raised_by_fkey(id, email, role),
      against_user_record:users!disputes_against_user_fkey(id, email, role),
      contract:contracts!disputes_contract_id_fkey(id, title, total_amount, currency)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (options?.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("getAdminDisputesList error:", error);
    return { disputes: [], total: 0, page, limit, totalPages: 0 };
  }

  return {
    disputes: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function resolveAdminDispute(
  disputeId: string,
  resolution: { status: "resolved" | "closed" | "under_review"; resolutionNotes: string },
  notes: string
) {
  const session = await requireAdminPermission("disputes:resolve");
  const adminClient = (await createAdminClient()) as any;

  const { data: before } = await adminClient
    .from("disputes")
    .select("*")
    .eq("id", disputeId)
    .single();

  if (!before) throw new Error("Dispute case not found");

  const updates: any = {
    status: resolution.status,
    resolution: resolution.resolutionNotes,
    admin_id: session.userId,
    resolved_at: resolution.status === "resolved" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error } = await adminClient
    .from("disputes")
    .update(updates)
    .eq("id", disputeId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction({
    adminId: session.userId,
    action: `RESOLVE_DISPUTE:${resolution.status.toUpperCase()}`,
    resourceType: "dispute",
    resourceId: disputeId,
    oldValues: { status: before.status, resolution: before.resolution },
    newValues: updates,
    notes: `${notes} | Resolution: ${resolution.resolutionNotes}`,
  });

  revalidatePath("/super-admin/disputes");
  return { success: true, updated };
}

// ==========================================
// 10. VERIFICATIONS QUEUE
// ==========================================

export async function getAdminVerificationQueue() {
  await requireAdminPermission("verifications:read");
  const adminClient = (await createAdminClient()) as any;

  const [freelancersRes, clientsRes, pendingUsersRes, docSettingsRes] = await Promise.all([
    adminClient
      .from("freelancer_profiles")
      .select("id, user_id, full_name, professional_headline, country, hourly_rate, preferred_currency, identity_verification_status, created_at, user:users!freelancer_profiles_user_id_fkey(email, profile_status)")
      .order("created_at", { ascending: true }),
    adminClient
      .from("client_profiles")
      .select("id, user_id, full_name, company_name, company_website, industry, company_size, country, hiring_requirements, business_verification_status, created_at, user:users!client_profiles_user_id_fkey(email, profile_status)")
      .order("created_at", { ascending: true }),
    adminClient
      .from("users")
      .select("id, role, profile_status")
      .eq("profile_status", "pending_verification"),
    adminClient
      .from("platform_settings")
      .select("key, value_json")
      .like("key", "verification_doc:%"),
  ]);

  const pendingUserIds = new Set((pendingUsersRes.data || []).map((u: any) => u.id));
  const docSettings = docSettingsRes.data || [];

  const findDocSetting = (role: "client" | "freelancer", userId: string) =>
    docSettings.find((d: any) => d.key === `verification_doc:${role}:${userId}`)?.value_json || null;

  const rawFreelancers = (freelancersRes.data || []).filter(
    (f: any) =>
      f.identity_verification_status === "pending" ||
      pendingUserIds.has(f.user_id) ||
      f.user?.profile_status === "pending_verification"
  );

  const rawClients = (clientsRes.data || []).filter(
    (c: any) =>
      c.business_verification_status === "pending" ||
      pendingUserIds.has(c.user_id) ||
      c.user?.profile_status === "pending_verification"
  );

  const freelancers = await Promise.all(
    rawFreelancers.map(async (f: any) => {
      const docMeta = findDocSetting("freelancer", f.user_id);
      let signedUrl: string | null = null;
      if (docMeta?.path) {
        try {
          const { data: signed } = await adminClient.storage
            .from(docMeta.bucket || "verification-docs")
            .createSignedUrl(docMeta.path, 3600);
          signedUrl = signed?.signedUrl || null;
        } catch {}
      }
      return {
        ...f,
        verificationDocument: docMeta ? { ...docMeta, signedUrl } : null,
      };
    })
  );

  const clients = await Promise.all(
    rawClients.map(async (c: any) => {
      const meta = parseHiringMetadata(c.hiring_requirements);
      const docMeta = meta.verification_doc || findDocSetting("client", c.user_id);
      let signedUrl: string | null = null;
      if (docMeta?.path) {
        try {
          const { data: signed } = await adminClient.storage
            .from(docMeta.bucket || "verification-docs")
            .createSignedUrl(docMeta.path, 3600);
          signedUrl = signed?.signedUrl || null;
        } catch {}
      }
      return {
        ...c,
        verificationDocument: docMeta ? { ...docMeta, signedUrl } : null,
      };
    })
  );

  return {
    freelancers,
    clients,
  };
}

// ==========================================
// 11. NOTIFICATIONS CENTER
// ==========================================

export async function sendAdminBroadcastNotification(params: {
  title: string;
  message: string;
  target: "all" | "clients" | "freelancers";
  type?: string;
}) {
  const session = await requireAdminPermission("notifications:broadcast");
  const adminClient = (await createAdminClient()) as any;

  if (!params.title || !params.message) {
    throw new Error("Title and message content are required.");
  }

  let query = adminClient.from("users").select("id, role");
  if (params.target === "clients") {
    query = query.eq("role", "client");
  } else if (params.target === "freelancers") {
    query = query.eq("role", "freelancer");
  }

  const { data: targetUsers, error: usersErr } = await query;
  if (usersErr || !targetUsers || targetUsers.length === 0) {
    throw new Error("No target users found for announcement.");
  }

  const notificationPayloads = targetUsers.map((u: any) => ({
    user_id: u.id,
    type: "new_message",
    title: params.title,
    message: params.message,
    is_read: false,
    created_at: new Date().toISOString(),
  }));

  const { error: insertErr } = await adminClient
    .from("notifications")
    .insert(notificationPayloads);

  if (insertErr) throw new Error(insertErr.message);

  await logAdminAction({
    adminId: session.userId,
    action: `BROADCAST_NOTIFICATION:${params.target.toUpperCase()}`,
    resourceType: "notifications",
    notes: `Broadcast to ${targetUsers.length} users. Title: ${params.title}`,
    newValues: { target: params.target, title: params.title, recipientCount: targetUsers.length },
  });

  return { success: true, count: targetUsers.length };
}

// ==========================================
// 12. PLATFORM SETTINGS
// ==========================================

export async function getAdminPlatformSettings() {
  await requireAdminPermission("settings:read");
  const adminClient = (await createAdminClient()) as any;

  const { data, error } = await adminClient
    .from("platform_settings")
    .select("*")
    .order("key", { ascending: true });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function updateAdminPlatformSetting(
  key: string,
  value: string,
  valueJson: any = null,
  description?: string
) {
  const session = await requireAdminPermission("settings:manage");
  const adminClient = (await createAdminClient()) as any;

  const { data: before } = await adminClient
    .from("platform_settings")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  const payload: any = {
    key,
    value,
    value_json: valueJson,
    description: description || before?.description || null,
    updated_by: session.userId,
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error } = await adminClient
    .from("platform_settings")
    .upsert(payload, { onConflict: "key" })
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction({
    adminId: session.userId,
    action: "UPDATE_PLATFORM_SETTING",
    resourceType: "platform_settings",
    resourceId: updated.id,
    oldValues: before || null,
    newValues: payload,
    notes: `Updated platform configuration key: ${key}`,
  });

  revalidatePath("/super-admin/settings");
  return { success: true, updated };
}

// ==========================================
// 13. ADMIN MANAGEMENT & ROLES
// ==========================================

export async function getAdminUsersList() {
  await requireAdminPermission("admins:read");
  const adminClient = (await createAdminClient()) as any;

  const [adminsRes, rolesSettingRes] = await Promise.all([
    adminClient
      .from("users")
      .select("id, email, role, profile_status, is_active, created_at, last_seen_at")
      .eq("role", "admin"),
    adminClient
      .from("platform_settings")
      .select("value_json")
      .eq("key", "admin_role_assignments")
      .maybeSingle(),
  ]);

  const assignments = rolesSettingRes.data?.value_json || {};

  const admins = (adminsRes.data || []).map((admin: any) => ({
    ...admin,
    assignedRole: assignments[admin.id] || assignments[admin.email] || "SUPER_ADMIN",
  }));

  return admins;
}

export async function updateAdminUserRole(
  targetUserId: string,
  newRole: AdminRole,
  notes: string
) {
  const session = await requireSuperAdmin();
  const adminClient = (await createAdminClient()) as any;

  const { data: targetUser } = await adminClient
    .from("users")
    .select("id, email, role")
    .eq("id", targetUserId)
    .single();

  if (!targetUser) throw new Error("Target administrator user not found");

  // Load existing assignments
  const { data: roleSetting } = await adminClient
    .from("platform_settings")
    .select("value_json")
    .eq("key", "admin_role_assignments")
    .maybeSingle();

  const currentAssignments = roleSetting?.value_json || {};
  const previousRole = currentAssignments[targetUserId] || "ADMIN";

  const updatedAssignments = {
    ...currentAssignments,
    [targetUserId]: newRole,
  };

  await adminClient.from("platform_settings").upsert({
    key: "admin_role_assignments",
    value: "configured",
    value_json: updatedAssignments,
    description: "Granular administrative RBAC role assignments",
    updated_by: session.userId,
    updated_at: new Date().toISOString(),
  });

  await logAdminAction({
    adminId: session.userId,
    action: `UPDATE_ADMIN_ROLE:${newRole}`,
    resourceType: "user",
    resourceId: targetUserId,
    oldValues: { assignedRole: previousRole },
    newValues: { assignedRole: newRole },
    notes: notes || `Admin role updated to ${newRole}`,
  });

  revalidatePath("/super-admin/admins");
  return { success: true };
}

// ==========================================
// 14. SERVICE CATEGORIES GOVERNANCE
// ==========================================

export async function toggleAdminCategoryStatus(categoryId: string, isActive: boolean) {
  const session = await requireAdminPermission("projects:moderate");
  const adminClient = (await createAdminClient()) as any;

  const { data: before } = await adminClient
    .from("categories")
    .select("id, name, is_active")
    .eq("id", categoryId)
    .single();

  if (!before) throw new Error("Category not found");

  const { data: updated, error } = await adminClient
    .from("categories")
    .update({ is_active: isActive })
    .eq("id", categoryId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction({
    adminId: session.userId,
    action: `CATEGORY_STATUS:${isActive ? "ACTIVE" : "DISABLED"}`,
    resourceType: "category",
    resourceId: categoryId,
    oldValues: { is_active: before.is_active },
    newValues: { is_active: isActive },
    notes: `Category "${before.name}" set to ${isActive ? "Active" : "Disabled"}`,
  });

  revalidatePath("/super-admin/services");
  return { success: true, updated };
}

export async function createAdminCategory(name: string) {
  const session = await requireAdminPermission("projects:moderate");
  const adminClient = (await createAdminClient()) as any;

  const trimmed = (name || "").trim();
  if (trimmed.length < 2) {
    throw new Error("Category name must be at least 2 characters.");
  }

  const slug = trimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const { data: created, error } = await adminClient
    .from("categories")
    .insert({ name: trimmed, slug, is_active: true })
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction({
    adminId: session.userId,
    action: "CREATE_CATEGORY",
    resourceType: "category",
    resourceId: created.id,
    newValues: created,
    notes: `Created marketplace service category: ${trimmed}`,
  });

  revalidatePath("/super-admin/services");
  return { success: true, created };
}
