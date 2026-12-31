"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  parseHiringMetadata,
  ClientHiringMetadata,
  calculateClientProfileCompletion,
} from "@/lib/client-utils";
import { convertCurrency } from "@/lib/currency";
import { getOrCreateWallet, DEFAULT_CURRENCY, SupportedCurrency } from "@/lib/financial";

export interface ClientWalletCoverageResult {
  eligible: boolean;
  isFrozen: boolean;
  totalAmount: number;
  requiredPercentage: number;
  requiredAmount: number;
  availableAmount: number;
  shortfallAmount: number;
  currency: string;
  walletCurrency: string;
  walletAvailableNative: number;
  shortfallInWalletCurrency: number;
}

async function evaluateClientWalletCoverage(
  adminClient: any,
  userId: string,
  clientProfile: any,
  totalAmount: number,
  targetCurrency: string = "USD"
): Promise<ClientWalletCoverageResult> {
  const contractCurrency = (targetCurrency || "USD").toUpperCase();
  const requiredPercentage = 30;
  const requiredAmount = Number((Number(totalAmount || 0) * 0.3).toFixed(2));
  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const preferredWalletCurrency = (hiringMeta.currency_preference || DEFAULT_CURRENCY).toUpperCase();

  let isFrozen = false;
  let availableInContractCurrency = 0;
  let walletCurrency = preferredWalletCurrency;
  let walletAvailableNative = 0;

  const { data: walletRows = [] } = await adminClient
    .from("wallets")
    .select("id, currency, available_balance, is_frozen, freeze_reason")
    .eq("user_id", userId)
    .eq("wallet_type", "client");

  if (walletRows && walletRows.length > 0) {
    for (const w of walletRows) {
      if (w.is_frozen) {
        isFrozen = true;
      }
      const bal = Number(w.available_balance || 0);
      const cur = (w.currency || DEFAULT_CURRENCY).toUpperCase();
      availableInContractCurrency += convertCurrency(bal, cur, contractCurrency);
    }

    const displayWallet =
      walletRows.find((w: any) => (w.currency || "").toUpperCase() === preferredWalletCurrency) ||
      walletRows.find((w: any) => (w.currency || "").toUpperCase() === contractCurrency) ||
      walletRows[0];

    walletCurrency = (displayWallet?.currency || preferredWalletCurrency).toUpperCase();
    walletAvailableNative = Number(displayWallet?.available_balance || 0);
  } else {
    const fallbackWallet = await getOrCreateWallet(
      userId,
      "client",
      preferredWalletCurrency as SupportedCurrency
    );
    isFrozen = Boolean(fallbackWallet.isFrozen);
    walletCurrency = (fallbackWallet.currency || preferredWalletCurrency).toUpperCase();
    walletAvailableNative = Number(fallbackWallet.availableBalance || 0);
    availableInContractCurrency = convertCurrency(
      walletAvailableNative,
      walletCurrency,
      contractCurrency
    );
  }

  const roundedAvailable = Number(availableInContractCurrency.toFixed(2));
  const shortfallAmount = Number(Math.max(0, requiredAmount - availableInContractCurrency).toFixed(2));
  const shortfallInWalletCurrency = Number(
    convertCurrency(shortfallAmount, contractCurrency, walletCurrency).toFixed(2)
  );
  const eligible = !isFrozen && availableInContractCurrency + 0.0001 >= requiredAmount;

  return {
    eligible,
    isFrozen,
    totalAmount: Number(Number(totalAmount || 0).toFixed(2)),
    requiredPercentage,
    requiredAmount,
    availableAmount: roundedAvailable,
    shortfallAmount,
    currency: contractCurrency,
    walletCurrency,
    walletAvailableNative: Number(walletAvailableNative.toFixed(2)),
    shortfallInWalletCurrency,
  };
}

export async function getProposalWalletCoverage(
  proposalId: string
): Promise<ClientWalletCoverageResult | null> {
  const { user, clientProfile, adminClient } = await getAuthenticatedClient();
  const { data: proposal } = await adminClient
    .from("proposals")
    .select("id, bid_amount, currency, project:projects(client_id, currency)")
    .eq("id", proposalId)
    .maybeSingle();

  if (!proposal || proposal.project?.client_id !== clientProfile?.id) {
    return null;
  }

  return evaluateClientWalletCoverage(
    adminClient,
    user.id,
    clientProfile,
    Number(proposal.bid_amount || 0),
    proposal.currency || proposal.project?.currency || "USD"
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Auth & Context Helper
// ─────────────────────────────────────────────────────────────────────────────

export async function getAuthenticatedClient() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized: You must be logged in.");
  }

  // Verify role & Super Admin approval status
  const { data: userRecord } = await adminClient
    .from("users")
    .select("id, email, role, is_active, is_verified, profile_status, onboarding_completed")
    .eq("id", user.id)
    .single();

  if (userRecord?.role !== "client" && userRecord?.role !== "admin") {
    throw new Error("Forbidden: This workspace requires a client account.");
  }

  if (
    userRecord?.role !== "admin" &&
    (!userRecord?.onboarding_completed ||
      userRecord?.profile_status !== "active" ||
      userRecord?.is_active === false)
  ) {
    throw new Error("Pending Review: Your client profile is currently being reviewed by our team.");
  }

  // Get client profile
  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  return {
    user,
    userRecord,
    clientProfile,
    supabase,
    adminClient,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Profile Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function updateClientProfile(formData: {
  fullName?: string;
  companyName?: string;
  companyWebsite?: string;
  companyDescription?: string;
  industry?: string;
  companySize?: string;
  country?: string;
  timezone?: string;
  phone?: string;
  state?: string;
  city?: string;
  address?: string;
  linkedin?: string;
  language?: string;
  touchedFields?: string[];
}) {
  const { user, clientProfile, adminClient } = await getAuthenticatedClient();

  const currentMeta = parseHiringMetadata(clientProfile?.hiring_requirements);

  // Phone preservation logic:
  // - Ensure saving Company Overview or any unrelated field never modifies existing phone.
  // - Preserve existing phone when phone field is untouched.
  // - Only update phone when user explicitly changes it and submits a non-empty value.
  // - Never replace phone number with defaults, empty strings, or values from another profile.
  let resolvedPhone = currentMeta.phone;
  const isPhoneTouched = formData.touchedFields
    ? formData.touchedFields.includes("phone")
    : formData.phone !== undefined;

  if (isPhoneTouched && typeof formData.phone === "string") {
    const trimmedPhone = formData.phone.trim();
    if (trimmedPhone.length > 0) {
      resolvedPhone = trimmedPhone;
    }
  }

  const isStateTouched = formData.touchedFields ? formData.touchedFields.includes("state") : formData.state !== undefined;
  const isCityTouched = formData.touchedFields ? formData.touchedFields.includes("city") : formData.city !== undefined;
  const isAddressTouched = formData.touchedFields ? formData.touchedFields.includes("address") : formData.address !== undefined;
  const isLinkedinTouched = formData.touchedFields ? formData.touchedFields.includes("linkedin") : formData.linkedin !== undefined;
  const isLanguageTouched = formData.touchedFields ? formData.touchedFields.includes("language") : formData.language !== undefined;

  const updatedMeta: ClientHiringMetadata = {
    ...currentMeta,
    phone: resolvedPhone,
    state: isStateTouched && formData.state !== undefined ? formData.state.trim() : currentMeta.state,
    city: isCityTouched && formData.city !== undefined ? formData.city.trim() : currentMeta.city,
    address: isAddressTouched && formData.address !== undefined ? formData.address.trim() : currentMeta.address,
    linkedin: isLinkedinTouched && formData.linkedin !== undefined ? formData.linkedin.trim() : currentMeta.linkedin,
    language: isLanguageTouched && formData.language !== undefined ? formData.language.trim() : currentMeta.language,
  };

  // Build database update payload using only intended changed fields
  const updatePayload: Record<string, any> = {
    hiring_requirements: JSON.stringify(updatedMeta),
    updated_at: new Date().toISOString(),
  };

  const isFullNameTouched = formData.touchedFields
    ? formData.touchedFields.includes("fullName")
    : formData.fullName !== undefined;
  if (isFullNameTouched && typeof formData.fullName === "string") {
    const trimmed = formData.fullName.trim();
    if (trimmed.length > 0) {
      updatePayload.full_name = trimmed;
    }
  }

  const isCompanyNameTouched = formData.touchedFields
    ? formData.touchedFields.includes("companyName")
    : formData.companyName !== undefined;
  if (isCompanyNameTouched && typeof formData.companyName === "string") {
    const trimmed = formData.companyName.trim();
    if (trimmed.length > 0) {
      updatePayload.company_name = trimmed;
    }
  }

  if (formData.companyWebsite !== undefined) {
    updatePayload.company_website = formData.companyWebsite.trim();
  }
  if (formData.companyDescription !== undefined) {
    updatePayload.company_description = formData.companyDescription;
  }
  if (formData.industry !== undefined) {
    updatePayload.industry = formData.industry;
  }
  if (formData.companySize !== undefined) {
    updatePayload.company_size = formData.companySize;
  }
  if (formData.country !== undefined) {
    updatePayload.country = formData.country;
  }
  if (formData.timezone !== undefined) {
    updatePayload.timezone = formData.timezone;
  }

  // Calculate profile completion score using effective values and the centralized single source of truth
  const effectiveProfileForCalc = {
    full_name: updatePayload.full_name ?? clientProfile?.full_name,
    company_name: updatePayload.company_name ?? clientProfile?.company_name,
    company_website: updatePayload.company_website !== undefined ? updatePayload.company_website : clientProfile?.company_website,
    company_description: updatePayload.company_description !== undefined ? updatePayload.company_description : clientProfile?.company_description,
    industry: updatePayload.industry !== undefined ? updatePayload.industry : clientProfile?.industry,
    country: updatePayload.country !== undefined ? updatePayload.country : clientProfile?.country,
    timezone: updatePayload.timezone !== undefined ? updatePayload.timezone : clientProfile?.timezone,
  };
  updatePayload.profile_completion = calculateClientProfileCompletion(effectiveProfileForCalc, updatedMeta).score;

  const { error } = await adminClient
    .from("client_profiles")
    .update(updatePayload)
    .eq("user_id", user.id);

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }

  // Create notification for profile update
  await createNotification({
    userId: user.id,
    type: "new_message",
    title: "Company Profile Updated",
    message: "Your client and company profile changes were saved successfully.",
    actionUrl: "/dashboard/client/profile",
  });

  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/client/profile");
  return { success: true };
}

export async function uploadClientMedia(formData: FormData, bucketName: "avatars" | "company-logos") {
  const { user, adminClient } = await getAuthenticatedClient();

  const file = formData.get("file") as File | null;
  if (!file) throw new Error("No file provided");

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const uniqueKey = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error: uploadError } = await adminClient.storage
    .from(bucketName)
    .upload(uniqueKey, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = adminClient.storage
    .from(bucketName)
    .getPublicUrl(uniqueKey);

  const publicUrl = publicUrlData.publicUrl;

  // If avatar, update avatar_url
  if (bucketName === "avatars") {
    await adminClient
      .from("client_profiles")
      .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
      .eq("user_id", user.id);
  }

  revalidatePath("/dashboard/client/profile");
  return { success: true, url: publicUrl };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Settings Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function updateGeneralSettings(settings: {
  fullName?: string;
  dateFormat?: string;
  currencyPreference?: string;
  language?: string;
  timezone?: string;
}) {
  const { user, clientProfile, adminClient } = await getAuthenticatedClient();

  const currentMeta = parseHiringMetadata(clientProfile?.hiring_requirements);
  const updatedMeta: ClientHiringMetadata = {
    ...currentMeta,
    date_format: settings.dateFormat ?? currentMeta.date_format,
    currency_preference: settings.currencyPreference ?? currentMeta.currency_preference,
    language: settings.language ?? currentMeta.language,
  };

  const updateData: Record<string, any> = {
    hiring_requirements: JSON.stringify(updatedMeta),
    updated_at: new Date().toISOString(),
  };

  if (settings.fullName !== undefined && settings.fullName.trim() !== "") {
    updateData.full_name = settings.fullName.trim();
  }
  if (settings.timezone !== undefined) {
    updateData.timezone = settings.timezone;
  }

  const { error } = await adminClient
    .from("client_profiles")
    .update(updateData)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/client/settings");
  return { success: true };
}

export async function updatePassword(newPassword: string) {
  const { supabase, user } = await getAuthenticatedClient();

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(error.message);
  }

  await createNotification({
    userId: user.id,
    type: "new_message",
    title: "Security Alert: Password Changed",
    message: "Your account password was updated successfully.",
    actionUrl: "/dashboard/client/settings",
  });

  return { success: true };
}

export async function requestEmailChange(newEmail: string) {
  const { supabase } = await getAuthenticatedClient();

  const { error } = await supabase.auth.updateUser({
    email: newEmail,
  });

  if (error) {
    throw new Error(error.message);
  }

  return { success: true, message: `Verification link sent to ${newEmail}` };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Project Management Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function updateClientProject(
  projectId: string,
  data: {
    title: string;
    description: string;
    categoryId?: string;
    projectType: "fixed" | "hourly";
    budgetMin: number;
    budgetMax: number;
    currency?: string;
    experienceLevel: "entry" | "intermediate" | "expert";
    deadline?: string;
  }
) {
  const { clientProfile, adminClient } = await getAuthenticatedClient();

  // Verify ownership
  const { data: project } = await adminClient
    .from("projects")
    .select("id, client_id, status")
    .eq("id", projectId)
    .single();

  if (!project || project.client_id !== clientProfile.id) {
    throw new Error("Unauthorized: Project not found or access denied.");
  }

  // Prevent modifying critical fields if contract already exists
  const { count: contractCount } = await adminClient
    .from("contracts")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  if (contractCount && contractCount > 0) {
    throw new Error("Cannot alter core budget/contract fields for an active contract.");
  }

  const trimmedTitle = (data.title || "").trim();
  const trimmedDescription = (data.description || "").trim();
  if (trimmedTitle.length < 10) {
    throw new Error("Project title must be at least 10 characters.");
  }
  if (trimmedDescription.length < 50) {
    throw new Error("Project description must be at least 50 characters.");
  }
  if (Number(data.budgetMin) <= 0 || Number(data.budgetMax) <= 0) {
    throw new Error("Budget must be greater than zero.");
  }
  if (Number(data.budgetMin) > Number(data.budgetMax)) {
    throw new Error("Minimum budget cannot exceed maximum budget.");
  }

  const { error } = await adminClient
    .from("projects")
    .update({
      title: trimmedTitle,
      description: trimmedDescription,
      category_id: data.categoryId || null,
      project_type: data.projectType,
      budget_min: data.budgetMin,
      budget_max: data.budgetMax,
      currency: data.currency || "USD",
      experience_level: data.experienceLevel,
      deadline: data.deadline || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId);

  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/client/projects/${projectId}`);
  revalidatePath("/dashboard/client/projects");
  return { success: true };
}

export async function updateProjectStatus(projectId: string, newStatus: string) {
  const { clientProfile, adminClient } = await getAuthenticatedClient();

  const { data: project } = await adminClient
    .from("projects")
    .select("id, client_id, status, visibility")
    .eq("id", projectId)
    .single();

  if (!project || project.client_id !== clientProfile.id) {
    throw new Error("Unauthorized: Project not found or access denied.");
  }

  // Validate status transition
  const validStatuses = [
    "draft",
    "published",
    "receiving_proposals",
    "reviewing",
    "paused",
    "closed",
    "cancelled",
  ];
  if (!validStatuses.includes(newStatus)) {
    throw new Error(`Invalid status transition to ${newStatus}`);
  }

  const currentEffectiveStatus =
    project.status === "paused" || project.visibility === "paused"
      ? "paused"
      : project.status;

  // Lifecycle transition validation
  if (newStatus === "paused") {
    if (!["published", "receiving_proposals", "reviewing", "paused"].includes(currentEffectiveStatus)) {
      throw new Error(`Cannot pause a project with status '${currentEffectiveStatus}'.`);
    }
  } else if (newStatus === "published") {
    if (!["draft", "paused", "reviewing", "receiving_proposals", "published", "closed"].includes(currentEffectiveStatus)) {
      throw new Error(`Cannot publish or resume a project with status '${currentEffectiveStatus}'.`);
    }
  }

  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };

  if (newStatus === "paused") {
    updatePayload.status = "paused";
    updatePayload.visibility = "paused";
  } else if (newStatus === "published") {
    updatePayload.status = "published";
    updatePayload.visibility = "public";
  } else if (newStatus === "closed") {
    updatePayload.status = "closed";
    updatePayload.visibility = "private";
  } else {
    updatePayload.status = newStatus;
  }

  let { error } = await adminClient
    .from("projects")
    .update(updatePayload)
    .eq("id", projectId);

  // If database enum does not yet have 'paused' (error code 22P02)
  if (
    error &&
    newStatus === "paused" &&
    (error.code === "22P02" || error.message?.includes("project_status"))
  ) {
    const fallback = await adminClient
      .from("projects")
      .update({
        visibility: "paused",
        updated_at: new Date().toISOString(),
      })
      .eq("id", projectId);
    if (fallback.error) throw new Error(fallback.error.message);
  } else if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/dashboard/client/projects/${projectId}`);
  revalidatePath(`/dashboard/client/projects/${projectId}/edit`);
  revalidatePath(`/dashboard/client/projects/${projectId}/proposals`);
  revalidatePath("/dashboard/client/projects");
  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/freelancer/projects");
  revalidatePath("/browse-projects");
  return { success: true };
}

export async function deleteClientProject(projectId: string) {
  const { clientProfile, adminClient } = await getAuthenticatedClient();

  const { data: project } = await adminClient
    .from("projects")
    .select("id, client_id, status")
    .eq("id", projectId)
    .single();

  if (!project || project.client_id !== clientProfile.id) {
    throw new Error("Unauthorized: Project not found or access denied.");
  }

  // Check if contracts exist
  const { count: contractCount } = await adminClient
    .from("contracts")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  if (contractCount && contractCount > 0) {
    throw new Error("Projects with active or historical contracts cannot be deleted.");
  }

  // Soft delete / cancel or hard delete if draft
  if (project.status === "draft") {
    await adminClient.from("projects").delete().eq("id", projectId);
  } else {
    await adminClient
      .from("projects")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", projectId);
  }

  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/client/projects");
  revalidatePath(`/dashboard/client/projects/${projectId}`);
  revalidatePath("/browse-projects");
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Proposals Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function shortlistProposal(proposalId: string, shortlist: boolean) {
  const { clientProfile, adminClient } = await getAuthenticatedClient();

  const { data: proposal } = await adminClient
    .from("proposals")
    .select("id, project_id, status, projects(client_id)")
    .eq("id", proposalId)
    .single();

  if (!proposal || proposal.projects?.client_id !== clientProfile.id) {
    throw new Error("Unauthorized: Proposal does not belong to your project.");
  }

  const nextStatus = shortlist ? "shortlisted" : "pending";
  const { error } = await adminClient
    .from("proposals")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", proposalId);

  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/client/proposals/${proposalId}`);
  revalidatePath(`/dashboard/client/projects/${proposal.project_id}/proposals`);
  return { success: true, status: nextStatus };
}

export async function rejectProposal(proposalId: string) {
  const { clientProfile, adminClient } = await getAuthenticatedClient();

  const { data: proposal } = await adminClient
    .from("proposals")
    .select("id, project_id, status, projects(client_id)")
    .eq("id", proposalId)
    .single();

  if (!proposal || proposal.projects?.client_id !== clientProfile.id) {
    throw new Error("Unauthorized.");
  }

  const { error } = await adminClient
    .from("proposals")
    .update({ status: "rejected", updated_at: new Date().toISOString() })
    .eq("id", proposalId);

  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/client/proposals/${proposalId}`);
  return { success: true };
}

export async function acceptProposalAndCreateContract(proposalId: string): Promise<{
  success: boolean;
  contractId?: string;
  requiresMinimumDeposit?: boolean;
  error?: string;
  walletCoverage?: ClientWalletCoverageResult;
}> {
  const { user, clientProfile, adminClient } = await getAuthenticatedClient();

  // 1. Fetch proposal and project
  const { data: proposal, error: pErr } = await adminClient
    .from("proposals")
    .select("*, projects(*)")
    .eq("id", proposalId)
    .single();

  if (pErr || !proposal) throw new Error("Proposal not found.");
  if (proposal.projects.client_id !== clientProfile.id) {
    throw new Error("Unauthorized: Project owner mismatch.");
  }

  if (["withdrawn", "rejected"].includes(proposal.status)) {
    throw new Error(`Cannot accept a proposal with status "${proposal.status}".`);
  }

  // 2. Check if a contract already exists for this proposal
  const { data: existingContract } = await adminClient
    .from("contracts")
    .select("id")
    .eq("proposal_id", proposalId)
    .maybeSingle();

  if (existingContract) {
    return { success: true, contractId: existingContract.id };
  }

  const totalAmount = Number(proposal.bid_amount);
  const contractCurrency = (proposal.currency || proposal.projects?.currency || "USD").toUpperCase();

  const { isWalletEnabled } = await import("@/lib/financial");
  const walletEnabled = isWalletEnabled();

  if (walletEnabled) {
    // 2b. Mandatory 30% Minimum Wallet Balance Guard before approving/hiring freelancer
    const walletCoverage = await evaluateClientWalletCoverage(
      adminClient,
      user.id,
      clientProfile,
      totalAmount,
      contractCurrency
    );

    if (walletCoverage.isFrozen) {
      return {
        success: false,
        error: "Your client wallet is currently frozen. Please contact WEYVORA support before creating new contracts.",
        walletCoverage,
      };
    }

    if (!walletCoverage.eligible) {
      return {
        success: false,
        requiresMinimumDeposit: true,
        error: `Minimum 30% wallet balance (${contractCurrency} ${walletCoverage.requiredAmount.toFixed(2)}) is required before approving this candidate.`,
        walletCoverage,
      };
    }
  }

  const commissionRate = walletEnabled ? 0.05 : 0;
  const commissionAmount = totalAmount * commissionRate;
  const freelancerAmount = totalAmount - commissionAmount;

  // 3. Create contract
  const { data: newContract, error: cErr } = await adminClient
    .from("contracts")
    .insert({
      project_id: proposal.project_id,
      proposal_id: proposal.id,
      client_id: clientProfile.id,
      freelancer_id: proposal.freelancer_id,
      title: proposal.projects.title,
      description: proposal.cover_letter,
      project_type: proposal.projects.project_type,
      total_amount: totalAmount,
      currency: proposal.currency || "USD",
      platform_commission_rate: commissionRate,
      platform_commission_amount: commissionAmount,
      freelancer_amount: freelancerAmount,
      status: "active",
      start_date: new Date().toISOString().split("T")[0],
    })
    .select()
    .single();

  if (cErr) throw new Error(`Contract creation failed: ${cErr.message}`);

  // 4. Create default milestone for the deliverable
  await adminClient.from("milestones").insert({
    contract_id: newContract.id,
    title: "Phase 1: Complete Technical Deliverables & Acceptance",
    description: "Delivery of code repository, automated test suite, documentation, and client acceptance check.",
    amount: totalAmount,
    currency: proposal.currency || "USD",
    due_date: proposal.delivery_days
      ? new Date(Date.now() + proposal.delivery_days * 86400000).toISOString().split("T")[0]
      : null,
    status: "in_progress",
    display_order: 1,
  });

  // 5. Update proposal status to awarded
  await adminClient
    .from("proposals")
    .update({ status: "awarded", updated_at: new Date().toISOString() })
    .eq("id", proposalId);

  // 6. Update project status to awarded / in_progress
  await adminClient
    .from("projects")
    .update({ status: "awarded", awarded_at: new Date().toISOString() })
    .eq("id", proposal.project_id);

  // 7. Send notification to freelancer
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("user_id")
    .eq("id", proposal.freelancer_id)
    .single();

  if (flProfile?.user_id) {
    await createNotification({
      userId: flProfile.user_id,
      type: "proposal_accepted",
      title: "Proposal Accepted & Contract Created!",
      message: `Your proposal for "${proposal.projects.title}" was accepted. Milestone 1 is now active.`,
      actionUrl: "/dashboard/freelancer",
    });
  }

  revalidatePath("/dashboard/client/contracts");
  revalidatePath(`/dashboard/client/projects/${proposal.project_id}`);
  return { success: true, contractId: newContract.id };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Saved Talent Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function toggleSaveFreelancer(freelancerId: string) {
  const { user, clientProfile, adminClient } = await getAuthenticatedClient();

  const meta = parseHiringMetadata(clientProfile?.hiring_requirements);
  let savedList = meta.saved_freelancer_ids || [];

  const isSaved = savedList.includes(freelancerId);
  if (isSaved) {
    savedList = savedList.filter((id) => id !== freelancerId);
  } else {
    savedList = [...savedList, freelancerId];
  }

  meta.saved_freelancer_ids = savedList;

  const { error } = await adminClient
    .from("client_profiles")
    .update({
      hiring_requirements: JSON.stringify(meta),
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/client/saved-talent");
  revalidatePath("/freelancers");
  return { success: true, isSaved: !isSaved };
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Invitations Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function cancelClientInvitation(invitationId: string) {
  const { clientProfile, adminClient } = await getAuthenticatedClient();

  const { data: inv } = await adminClient
    .from("invitations")
    .select("id, client_id, status")
    .eq("id", invitationId)
    .single();

  if (!inv || inv.client_id !== clientProfile.id) {
    throw new Error("Unauthorized.");
  }

  const { error } = await adminClient
    .from("invitations")
    .update({ status: "cancelled" })
    .eq("id", invitationId);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/client/invitations");
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Milestones Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function approveMilestone(milestoneId: string) {
  const { clientProfile, adminClient, user } = await getAuthenticatedClient();

  // 1. Fetch milestone and contract
  const { data: milestone, error: mErr } = await adminClient
    .from("milestones")
    .select("*, contracts(client_id, freelancer_id, project_id, title)")
    .eq("id", milestoneId)
    .single();

  if (mErr || !milestone) throw new Error("Milestone not found.");
  if (milestone.contracts.client_id !== clientProfile.id) {
    throw new Error("Unauthorized: Contract client mismatch.");
  }

  // Idempotency & Status Check: Prevent double-approval and duplicate financial settlement
  if (milestone.status === "approved") {
    throw new Error("Milestone has already been approved and settled.");
  }

  if (["disputed", "cancelled"].includes(milestone.status)) {
    throw new Error(`Cannot approve milestone with status "${milestone.status}".`);
  }

  // Ensure milestone has been funded into escrow from Client Wallet before release
  const {
    isWalletEnabled,
    calculatePlatformCommission,
    executeLedgerTransaction,
    syncWalletBalances,
    getOrCreateWallet,
    fetchCompletedMilestoneFundingTxs,
    DEFAULT_CURRENCY,
  } = await import("@/lib/financial");

  if (!isWalletEnabled()) {
    const { error: statusOnlyErr } = await adminClient
      .from("milestones")
      .update({
        status: "approved",
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", milestoneId);

    if (statusOnlyErr) throw new Error(statusOnlyErr.message);

    const { data: fl } = await adminClient
      .from("freelancer_profiles")
      .select("user_id")
      .eq("id", milestone.contracts.freelancer_id)
      .single();

    if (fl?.user_id) {
      await createNotification({
        userId: fl.user_id,
        type: "milestone_approved",
        title: "Work Approved (Payment Handled Outside WEYVORA)",
        message: `Your deliverable for "${milestone.title}" was marked approved. During early access, payment is handled outside WEYVORA.`,
        actionUrl: `/dashboard/freelancer/contracts/${milestone.contract_id}`,
      });
    }

    revalidatePath("/dashboard/client/milestones");
    revalidatePath("/dashboard/client/contracts");
    revalidatePath(`/dashboard/client/contracts/${milestone.contract_id}`);
    revalidatePath("/dashboard/freelancer/contracts");
    revalidatePath(`/dashboard/freelancer/contracts/${milestone.contract_id}`);
    return { success: true, statusOnly: true };
  }

  let isEscrowFunded = milestone.status === "funded";
  if (!isEscrowFunded) {
    const fundingTxs = await fetchCompletedMilestoneFundingTxs(adminClient, {
      milestoneId,
    });
    isEscrowFunded = fundingTxs.length > 0;
  }

  if (!isEscrowFunded) {
    throw new Error(
      "Milestone escrow is not funded yet. Please click 'Fund Milestone from Wallet' before releasing payment."
    );
  }

  // 2. Update milestone status
  const { error: updateErr } = await adminClient
    .from("milestones")
    .update({
      status: "approved",
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", milestoneId);

  if (updateErr) throw new Error(updateErr.message);

  // 3. Double-entry Financial Settlement (5% WEYVORA commission, 95% Freelancer Net Take-Home)

  const currency = (milestone.currency || DEFAULT_CURRENCY) as import("@/lib/financial").SupportedCurrency;
  const commission = calculatePlatformCommission(Number(milestone.amount), currency);
  const netEarnings = commission.netFreelancerAmount;
  const platformFee = commission.platformCommissionAmount;

  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id, user_id, available_balance, total_earned")
    .eq("id", milestone.contracts.freelancer_id)
    .maybeSingle();

  const flUserId = flProfile?.user_id || milestone.contracts.freelancer_id;

  // Execute double-entry settlement transaction:
  // Debit milestone_escrow (100%), Credit freelancer_wallet (95%), Credit platform_revenue (5%)
  const refId = `SETTLE-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  const ledgerResult = await executeLedgerTransaction({
    referenceId: refId,
    type: "milestone_settlement",
    description: `Approved Milestone Settlement: "${milestone.title}" (Contract: "${milestone.contracts.title}")`,
    currency,
    fromUserId: user.id,
    toUserId: flUserId,
    contractId: milestone.contract_id,
    milestoneId: milestone.id,
    metadata: {
      client_company: clientProfile.company_name,
      gross_amount: commission.grossAmount,
      commission_rate: commission.commissionRate,
      platform_fee: platformFee,
      net_freelancer_earnings: netEarnings,
      approved_by_client_id: clientProfile.id,
    },
    entries: [
      {
        accountType: "milestone_escrow",
        accountId: milestone.id,
        entryType: "debit",
        amount: Number(milestone.amount),
        currency,
        description: `Escrow release for approved milestone "${milestone.title}"`,
      },
      {
        accountType: "freelancer_wallet",
        accountId: flUserId,
        entryType: "credit",
        amount: netEarnings,
        currency,
        description: `Freelancer net earnings (95% take-home)`,
      },
      {
        accountType: "platform_revenue",
        accountId: "weyvora_treasury",
        entryType: "credit",
        amount: platformFee,
        currency,
        description: `WEYVORA platform commission (5%)`,
      },
    ],
  });

  // Record commission record in commission_records table
  await adminClient.from("commission_records").insert({
    transaction_id: ledgerResult.transactionId,
    contract_id: milestone.contract_id,
    gross_amount: commission.grossAmount,
    commission_rate: commission.commissionRate,
    commission_amount: platformFee,
    freelancer_amount: netEarnings,
    currency,
  });

  // 4. Update client total spent & release reserved balance in Client Wallet
  const newSpent = Number(clientProfile.total_spent || 0) + Number(milestone.amount);
  await adminClient
    .from("client_profiles")
    .update({ total_spent: newSpent, updated_at: new Date().toISOString() })
    .eq("id", clientProfile.id);

  const clientWallet = await getOrCreateWallet(user.id, "client", currency);
  const updatedClientReserved = Math.max(0, clientWallet.reservedBalance - Number(milestone.amount));
  const updatedClientWalletSpent = clientWallet.totalSpent + Number(milestone.amount);
  await syncWalletBalances(user.id, "client", clientWallet.availableBalance, currency, {
    reserved: updatedClientReserved,
    spent: updatedClientWalletSpent,
  });

  // 4b. Sync Freelancer Wallet & Profile
  if (flProfile) {
    const updatedBalance = Number(flProfile.available_balance || 0) + netEarnings;
    const updatedEarned = Number(flProfile.total_earned || 0) + netEarnings;

    await syncWalletBalances(flProfile.user_id, "freelancer", updatedBalance, currency, {
      earned: updatedEarned,
    });
  }

  // 5. Notify Freelancer
  const { data: fl } = await adminClient
    .from("freelancer_profiles")
    .select("user_id")
    .eq("id", milestone.contracts.freelancer_id)
    .single();

  if (fl?.user_id) {
    await createNotification({
      userId: fl.user_id,
      type: "milestone_approved",
      title: "Milestone Approved!",
      message: `Your deliverable for "${milestone.title}" was approved by the client. Funds released to earnings ledger.`,
      actionUrl: "/dashboard/freelancer/earnings",
    });
  }

  revalidatePath("/dashboard/client/milestones");
  revalidatePath("/dashboard/client/contracts");
  revalidatePath(`/dashboard/client/contracts/${milestone.contract_id}`);
  revalidatePath("/dashboard/client/billing");
  revalidatePath("/dashboard/freelancer/earnings");
  return { success: true };
}

export async function requestMilestoneRevision(milestoneId: string, revisionNotes: string) {
  const { clientProfile, adminClient } = await getAuthenticatedClient();

  const { data: milestone } = await adminClient
    .from("milestones")
    .select("*, contracts(client_id, freelancer_id)")
    .eq("id", milestoneId)
    .single();

  if (!milestone || milestone.contracts.client_id !== clientProfile.id) {
    throw new Error("Unauthorized.");
  }

  const newRevisionCount = (milestone.revision_count || 0) + 1;
  const { error } = await adminClient
    .from("milestones")
    .update({
      status: "revision_requested",
      submission_notes: revisionNotes,
      revision_count: newRevisionCount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", milestoneId);

  if (error) throw new Error(error.message);

  // Notify freelancer
  const { data: fl } = await adminClient
    .from("freelancer_profiles")
    .select("user_id")
    .eq("id", milestone.contracts.freelancer_id)
    .single();

  if (fl?.user_id) {
    await createNotification({
      userId: fl.user_id,
      type: "milestone_revision",
      title: "Milestone Revision Requested",
      message: `The client requested changes on "${milestone.title}": "${revisionNotes}"`,
      actionUrl: "/dashboard/freelancer",
    });
  }

  revalidatePath("/dashboard/client/milestones");
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Reviews Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function submitFreelancerReview(data: {
  contractId: string;
  rating: number;
  title: string;
  comment: string;
}) {
  const { clientProfile, user, adminClient } = await getAuthenticatedClient();

  const { data: contract } = await adminClient
    .from("contracts")
    .select("*, freelancer_profiles(user_id)")
    .eq("id", data.contractId)
    .single();

  if (!contract || contract.client_id !== clientProfile.id) {
    throw new Error("Unauthorized: Only the contract client can leave a review.");
  }

  const freelancerUserId = contract.freelancer_profiles?.user_id;
  if (!freelancerUserId) throw new Error("Freelancer user record not found.");

  const { error } = await adminClient.from("reviews").insert({
    contract_id: data.contractId,
    reviewer_id: user.id,
    reviewee_id: freelancerUserId,
    rating: data.rating,
    title: data.title,
    comment: data.comment,
    is_public: true,
  });

  if (error) {
    if (error.code === "23505") {
      throw new Error("You have already reviewed this contract.");
    }
    throw new Error(error.message);
  }

  // Update contract status to completed if not already
  await adminClient
    .from("contracts")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", data.contractId);

  // Send notification to freelancer
  await createNotification({
    userId: freelancerUserId,
    type: "review_received",
    title: "New Review Received!",
    message: `${clientProfile.company_name || clientProfile.full_name} gave you a ${data.rating}-star review.`,
    actionUrl: "/dashboard/freelancer/profile",
  });

  revalidatePath("/dashboard/client/reviews");
  revalidatePath("/dashboard/client/contracts");
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. Notifications Actions
// ─────────────────────────────────────────────────────────────────────────────

export async function createNotification(payload: {
  userId: string;
  type: string;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}) {
  const adminClient = (await createAdminClient()) as any;
  return adminClient.from("notifications").insert({
    user_id: payload.userId,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    action_url: payload.actionUrl || null,
    metadata: payload.metadata || {},
    is_read: false,
  });
}

export async function markNotificationAsRead(notificationId: string) {
  const { user, adminClient } = await getAuthenticatedClient();

  const { error } = await adminClient
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/client/notifications");
  return { success: true };
}

export async function markAllNotificationsAsRead() {
  const { user, adminClient } = await getAuthenticatedClient();

  const { error } = await adminClient
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/client/notifications");
  return { success: true };
}

export async function deleteNotification(notificationId: string) {
  const { user, adminClient } = await getAuthenticatedClient();

  const { error } = await adminClient
    .from("notifications")
    .delete()
    .eq("id", notificationId)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/client/notifications");
  return { success: true };
}

export async function deactivateClientAccount() {
  try {
    const { user, adminClient, supabase } = await getAuthenticatedClient();

    const { error: updateErr } = await adminClient
      .from("users")
      .update({
        profile_status: "suspended",
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (updateErr) throw new Error(updateErr.message);

    // Record in audit log
    await adminClient.from("admin_audit_logs").insert({
      admin_id: user.id,
      action: "client_self_deactivation",
      resource_type: "user",
      resource_id: user.id,
      notes: "Client requested account deactivation via settings portal.",
    });

    await supabase.auth.signOut();
    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message, success: false };
  }
}
