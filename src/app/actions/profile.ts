"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { generateSlug } from "@/lib/utils";
import {
  calculateClientProfileCompletion,
  normalizeClientCompanySize,
  normalizeClientIndustry,
  parseHiringMetadata,
} from "@/lib/client-utils";
import {
  calculateFreelancerProfileCompletion,
  isGenuinePortfolioProject,
} from "@/lib/freelancer-utils";

export async function updateFreelancerProfile(step: number, data: Record<string, unknown>) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required" };

  const {
    skills,
    experiences,
    education,
    portfolio,
    identityDocUploaded,
    gender,
    avatarUrl,
    ...restData
  } = data;

  // 1. Ensure freelancer profile exists for this authenticated user
  let { data: profile } = await adminClient
    .from("freelancer_profiles")
    .select("id, full_name, professional_headline, bio, hourly_rate, preferred_currency, country, timezone, languages")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) {
    const defaultName =
      (data.full_name as string) ||
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Freelancer";
    const slug = `${generateSlug(defaultName)}-${user.id.substring(0, 8)}`;
    const { data: newProfile, error: createErr } = await adminClient
      .from("freelancer_profiles")
      .insert({
        user_id: user.id,
        full_name: defaultName,
        profile_url_slug: slug,
        profile_completion: 0,
      })
      .select()
      .single();
    if (createErr) return { error: createErr.message };
    profile = newProfile;
  }

  // 2. Prepare payload for freelancer_profiles
  const profilePayload: Record<string, unknown> = {};
  if (data.full_name !== undefined) profilePayload.full_name = data.full_name;
  if (data.professional_headline !== undefined) profilePayload.professional_headline = data.professional_headline;
  if (data.bio !== undefined) profilePayload.bio = data.bio;
  if (data.hourly_rate !== undefined) {
    profilePayload.hourly_rate =
      data.hourly_rate === "" || data.hourly_rate === null ? null : Number(data.hourly_rate);
  }
  if (data.preferred_currency !== undefined) profilePayload.preferred_currency = data.preferred_currency;
  if (data.country !== undefined) profilePayload.country = data.country || null;
  if (data.timezone !== undefined) profilePayload.timezone = data.timezone || null;
  if (data.languages !== undefined) {
    profilePayload.languages = Array.isArray(data.languages) ? data.languages : [];
  }
  if (identityDocUploaded) {
    profilePayload.identity_verification_status = "pending";
  }

  // Handle avatar
  const safeAvatarUrl =
    typeof avatarUrl === "string" &&
    avatarUrl.length < 500 &&
    !avatarUrl.startsWith("data:")
      ? avatarUrl
      : undefined;
  if (safeAvatarUrl) {
    profilePayload.avatar_url = safeAvatarUrl;
  }

  // Calculate dynamic completion score based on authentic user inputs and persisted database records
  const effectiveProfile = {
    full_name: profilePayload.full_name ?? profile.full_name,
    professional_headline: profilePayload.professional_headline ?? profile.professional_headline,
    bio: profilePayload.bio ?? profile.bio,
    hourly_rate: profilePayload.hourly_rate ?? profile.hourly_rate,
    country: profilePayload.country ?? profile.country,
    timezone: profilePayload.timezone ?? profile.timezone,
    languages: profilePayload.languages ?? profile.languages,
  };

  const [existingSkillsRes, existingExpRes, existingEduRes, existingPortRes] = await Promise.all([
    Array.isArray(skills)
      ? Promise.resolve(skills)
      : adminClient.from("freelancer_skills").select("id").eq("freelancer_id", profile.id).then((r: any) => r.data || []),
    Array.isArray(experiences)
      ? Promise.resolve(experiences)
      : adminClient.from("work_experience").select("id").eq("freelancer_id", profile.id).then((r: any) => r.data || []),
    Array.isArray(education)
      ? Promise.resolve(education)
      : adminClient.from("education").select("id").eq("freelancer_id", profile.id).then((r: any) => r.data || []),
    Array.isArray(portfolio)
      ? Promise.resolve(portfolio.filter(isGenuinePortfolioProject))
      : adminClient
          .from("portfolios")
          .select("id, title, skills, description")
          .eq("freelancer_id", profile.id)
          .then((r: any) => (r.data || []).filter(isGenuinePortfolioProject)),
  ]);

  const completionResult = calculateFreelancerProfileCompletion(effectiveProfile, {
    skills: existingSkillsRes,
    experiences: existingExpRes,
    education: existingEduRes,
    portfolio: existingPortRes,
    languages: Array.isArray(profilePayload.languages) ? (profilePayload.languages as string[]) : profile.languages,
  });
  profilePayload.profile_completion = completionResult.score;

  // Update freelancer_profiles
  const { error: updateErr } = await adminClient
    .from("freelancer_profiles")
    .update(profilePayload)
    .eq("id", profile.id);

  if (updateErr) return { error: updateErr.message };

  // 3. Handle Skills persistence
  if (Array.isArray(skills)) {
    await adminClient
      .from("freelancer_skills")
      .delete()
      .eq("freelancer_id", profile.id);

    for (const skillName of skills) {
      if (!skillName || typeof skillName !== "string" || !skillName.trim()) continue;
      const cleanName = skillName.trim();
      const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

      let { data: skillRecord } = await adminClient
        .from("skills")
        .select("id")
        .eq("name", cleanName)
        .maybeSingle();

      if (!skillRecord) {
        const { data: createdSkill } = await adminClient
          .from("skills")
          .insert({
            name: cleanName,
            slug: slug || "skill-" + Date.now(),
            category: "General",
          })
          .select("id")
          .single();
        skillRecord = createdSkill;
      }

      if (skillRecord?.id) {
        await adminClient.from("freelancer_skills").insert({
          freelancer_id: profile.id,
          skill_id: skillRecord.id,
          level: "intermediate",
        });
      }
    }
  }

  // 4. Handle Work Experience persistence
  if (Array.isArray(experiences)) {
    await adminClient
      .from("work_experience")
      .delete()
      .eq("freelancer_id", profile.id);

    for (const exp of experiences) {
      if (!exp.company || !exp.role) continue;
      await adminClient.from("work_experience").insert({
        freelancer_id: profile.id,
        company_name: String(exp.company).trim(),
        job_title: String(exp.role).trim(),
        description: exp.description ? String(exp.description).trim() : null,
        start_date: new Date().toISOString().split("T")[0],
        is_current: exp.period ? String(exp.period).toLowerCase().includes("present") : true,
      });
    }
  }

  // 5. Handle Education persistence
  if (Array.isArray(education)) {
    await adminClient
      .from("education")
      .delete()
      .eq("freelancer_id", profile.id);

    for (const edu of education) {
      if (!edu.institution || !edu.degree) continue;
      const yearNum = parseInt(String(edu.year), 10);
      await adminClient.from("education").insert({
        freelancer_id: profile.id,
        institution_name: String(edu.institution).trim(),
        degree: String(edu.degree).trim(),
        start_year: isNaN(yearNum) ? null : yearNum,
        end_year: isNaN(yearNum) ? null : yearNum,
      });
    }
  }

  // 6. Handle Portfolio persistence (preserves proposal templates & services)
  if (Array.isArray(portfolio)) {
    const { data: existingRows } = await adminClient
      .from("portfolios")
      .select("id, title, skills, description")
      .eq("freelancer_id", profile.id);

    const portfolioIdsToDelete = (existingRows || [])
      .filter((r: any) => isGenuinePortfolioProject(r))
      .map((r: any) => r.id);

    if (portfolioIdsToDelete.length > 0) {
      await adminClient
        .from("portfolios")
        .delete()
        .in("id", portfolioIdsToDelete);
    }

    for (const item of portfolio) {
      if (!item.title || !String(item.title).trim()) continue;
      if (!isGenuinePortfolioProject(item)) continue;
      await adminClient.from("portfolios").insert({
        freelancer_id: profile.id,
        title: String(item.title).trim(),
        project_url: item.url ? String(item.url).trim() : "",
        description: item.description ? String(item.description).trim() : null,
        skills: ["portfolio:project"],
      });
    }
  }

  // 7. Update user's onboarding step using admin client
  await adminClient
    .from("users")
    .update({ onboarding_step: step })
    .eq("id", user.id);

  try {
    await supabase.auth.updateUser({
      data: {
        ...(data.full_name ? { full_name: data.full_name } : {}),
        ...(safeAvatarUrl ? { avatar_url: safeAvatarUrl } : {}),
        ...(gender ? { gender } : {}),
      },
    });
  } catch {}

  revalidatePath("/onboarding");
  return { error: null };
}

async function persistOnboardingAvatarToStorage(
  adminClient: any,
  userId: string,
  avatarDataOrUrl: unknown
): Promise<string | undefined> {
  if (typeof avatarDataOrUrl !== "string") return undefined;
  const trimmed = avatarDataOrUrl.trim();
  if (!trimmed) return undefined;

  if (!trimmed.startsWith("data:")) {
    return trimmed;
  }

  // Convert base64 data URI uploaded from onboarding into a real Supabase Storage object
  const match = trimmed.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    return trimmed.length < 200_000 ? trimmed : undefined;
  }

  const mime = match[1];
  const base64Body = match[2];
  const extRaw = mime.split("/")[1]?.toLowerCase() || "png";
  const ext = extRaw === "jpeg" ? "jpg" : extRaw.replace(/[^a-z0-9]/g, "") || "png";
  const uniqueKey = `${userId}/onboarding-${Date.now()}.${ext}`;

  try {
    const buffer = Buffer.from(base64Body, "base64");
    const { error: uploadError } = await adminClient.storage
      .from("avatars")
      .upload(uniqueKey, buffer, {
        contentType: mime,
        upsert: true,
      });

    if (!uploadError) {
      const { data: publicUrlData } = adminClient.storage
        .from("avatars")
        .getPublicUrl(uniqueKey);
      if (publicUrlData?.publicUrl) {
        return publicUrlData.publicUrl;
      }
    }
  } catch {
    // Fallback below if storage bucket is unavailable in local/test runs
  }

  return trimmed.length < 200_000 ? trimmed : undefined;
}

export async function uploadOnboardingAvatar(
  formData: FormData,
  role: "client" | "freelancer" = "client"
) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required to upload photo.", url: null };

  const file = formData.get("file") as File | null;
  if (!file) return { error: "No image file provided.", url: null };

  if (file.size > 5 * 1024 * 1024) {
    return { error: "Avatar image must be under 5MB.", url: null };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeExt = ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "jpg";
  const uniqueKey = `${user.id}/onboarding-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error: uploadError } = await adminClient.storage
    .from("avatars")
    .upload(uniqueKey, buffer, {
      contentType: file.type || "image/jpeg",
      upsert: true,
    });

  if (uploadError) {
    return { error: `Upload failed: ${uploadError.message}`, url: null };
  }

  const { data: publicUrlData } = adminClient.storage
    .from("avatars")
    .getPublicUrl(uniqueKey);
  const publicUrl = publicUrlData?.publicUrl || null;

  if (publicUrl) {
    const table = role === "freelancer" ? "freelancer_profiles" : "client_profiles";
    await adminClient
      .from(table)
      .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
      .eq("user_id", user.id);

    try {
      await supabase.auth.updateUser({ data: { avatar_url: publicUrl } });
    } catch {}
  }

  return { error: null, url: publicUrl };
}

async function ensureVerificationDocsBucket(adminClient: any) {
  try {
    const { data: bucket } = await adminClient.storage.getBucket("verification-docs");
    if (!bucket) {
      await adminClient.storage.createBucket("verification-docs", {
        public: false,
        fileSizeLimit: 15 * 1024 * 1024,
      });
    }
  } catch {
    try {
      await adminClient.storage.createBucket("verification-docs", {
        public: false,
        fileSizeLimit: 15 * 1024 * 1024,
      });
    } catch {
      // Bucket may already exist
    }
  }
}

export async function uploadOnboardingVerificationDoc(
  formData: FormData,
  role: "client" | "freelancer"
) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expired. Please sign in again.", doc: null };

  const file = formData.get("file") as File | null;
  if (!file) return { error: "No document file provided.", doc: null };

  if (file.size > 15 * 1024 * 1024) {
    return { error: "Document size exceeds 15MB limit.", doc: null };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
  const allowedExts = ["pdf", "png", "jpg", "jpeg", "webp"];
  if (!allowedExts.includes(ext)) {
    return { error: "Please upload a PDF, PNG, JPG, or WebP document.", doc: null };
  }

  const formattedSize =
    file.size > 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(file.size / 1024))} KB`;

  const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const uniqueKey = `${role}/${user.id}/${Date.now()}-${cleanFileName}`;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  await ensureVerificationDocsBucket(adminClient);

  let storageBucket = "verification-docs";
  let uploadError: any = null;

  const primaryUpload = await adminClient.storage
    .from("verification-docs")
    .upload(uniqueKey, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: true,
    });
  uploadError = primaryUpload.error;

  // Fallback to existing project-attachments bucket only if private bucket creation is blocked
  if (uploadError) {
    const fallbackUpload = await adminClient.storage
      .from("project-attachments")
      .upload(`verification-docs/${uniqueKey}`, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: true,
      });
    if (!fallbackUpload.error) {
      storageBucket = "project-attachments";
      uploadError = null;
    }
  }

  if (uploadError) {
    return { error: `Document upload failed: ${uploadError.message}`, doc: null };
  }

  const storedPath =
    storageBucket === "project-attachments" ? `verification-docs/${uniqueKey}` : uniqueKey;

  const docMeta = {
    bucket: storageBucket,
    path: storedPath,
    fileName: file.name,
    fileSize: formattedSize,
    mimeType: file.type || "application/octet-stream",
    uploadedAt: new Date().toISOString(),
  };

  // Persist canonically in platform_settings for both clients and freelancers
  await adminClient.from("platform_settings").upsert({
    key: `verification_doc:${role}:${user.id}`,
    value: file.name,
    value_json: docMeta,
    description: `Uploaded ${role} verification document metadata`,
    updated_by: user.id,
    updated_at: new Date().toISOString(),
  });

  // Also mirror into client_profiles.hiring_requirements JSON if client
  if (role === "client") {
    const { data: existingClient } = await adminClient
      .from("client_profiles")
      .select("id, hiring_requirements")
      .eq("user_id", user.id)
      .maybeSingle();

    const currentMeta = parseHiringMetadata(existingClient?.hiring_requirements);
    const nextMeta = { ...currentMeta, verification_doc: docMeta };

    if (existingClient) {
      await adminClient
        .from("client_profiles")
        .update({
          hiring_requirements: JSON.stringify(nextMeta),
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
    }
  }

  revalidatePath("/onboarding");
  revalidatePath("/super-admin/verifications");
  revalidatePath("/super-admin/clients");
  revalidatePath("/super-admin/freelancers");
  return { error: null, doc: docMeta };
}

export async function removeOnboardingVerificationDoc(role: "client" | "freelancer") {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expired." };

  await adminClient
    .from("platform_settings")
    .delete()
    .eq("key", `verification_doc:${role}:${user.id}`);

  if (role === "client") {
    const { data: existingClient } = await adminClient
      .from("client_profiles")
      .select("id, hiring_requirements")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingClient) {
      const currentMeta = parseHiringMetadata(existingClient.hiring_requirements);
      delete currentMeta.verification_doc;
      await adminClient
        .from("client_profiles")
        .update({
          hiring_requirements: JSON.stringify(currentMeta),
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
    }
  }

  return { error: null };
}

export async function updateClientProfile(step: number, data: Record<string, unknown>) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expired. Please sign in again." };

  const {
    gender,
    phone,
    state,
    city,
    address,
    linkedin,
    language,
    hiring_requirements,
    company_description,
    avatar_url,
    ...restClientData
  } = data;

  const resolvedAvatarUrl = await persistOnboardingAvatarToStorage(
    adminClient,
    user.id,
    avatar_url
  );

  // Update user_metadata in Supabase Auth (avoid saving massive base64 in JWT cookies!)
  const safeClientAvatar =
    typeof resolvedAvatarUrl === "string" &&
    resolvedAvatarUrl.length < 500 &&
    !resolvedAvatarUrl.startsWith("data:")
      ? resolvedAvatarUrl
      : undefined;

  try {
    await supabase.auth.updateUser({
      data: {
        ...(restClientData.full_name ? { full_name: restClientData.full_name } : {}),
        ...(safeClientAvatar ? { avatar_url: safeClientAvatar } : {}),
        ...(gender ? { gender } : {}),
      },
    });
  } catch {}

  // Ensure record in users exists and has role client using adminClient
  const { error: userUpsertErr } = await adminClient.from("users").upsert(
    {
      id: user.id,
      email: user.email,
      role: "client",
      onboarding_step: step,
    },
    { onConflict: "id" }
  );
  if (userUpsertErr) return { error: userUpsertErr.message };

  // Check if client profile exists, upsert if missing
  const { data: existing } = await adminClient
    .from("client_profiles")
    .select(
      "id, full_name, avatar_url, company_name, company_website, company_description, industry, company_size, hiring_requirements, country, timezone"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  const existingMeta = parseHiringMetadata(existing?.hiring_requirements);
  const hiringText =
    typeof hiring_requirements === "string" ? hiring_requirements.trim() : "";
  const descriptionText =
    typeof company_description === "string" ? company_description.trim() : "";

  const updatedMeta = {
    ...existingMeta,
    ...(typeof phone === "string" && phone.trim() ? { phone: phone.trim() } : {}),
    ...(typeof state === "string" && state.trim() ? { state: state.trim() } : {}),
    ...(typeof city === "string" && city.trim() ? { city: city.trim() } : {}),
    ...(typeof address === "string" && address.trim() ? { address: address.trim() } : {}),
    ...(typeof linkedin === "string" && linkedin.trim() ? { linkedin: linkedin.trim() } : {}),
    ...(typeof language === "string" && language.trim() ? { language: language.trim() } : {}),
    ...(hiringText ? { hiring_summary: hiringText } : {}),
  };

  const clientData: Record<string, unknown> = {
    ...restClientData,
    updated_at: new Date().toISOString(),
  };

  if (typeof restClientData.full_name === "string" && restClientData.full_name.trim()) {
    clientData.full_name = restClientData.full_name.trim();
  }
  if (typeof restClientData.company_name === "string" && restClientData.company_name.trim()) {
    clientData.company_name = restClientData.company_name.trim();
  }
  if (typeof restClientData.company_website === "string") {
    clientData.company_website = restClientData.company_website.trim();
  }
  if (typeof restClientData.industry === "string" && restClientData.industry.trim()) {
    clientData.industry = normalizeClientIndustry(restClientData.industry);
  }
  if (typeof restClientData.company_size === "string" && restClientData.company_size.trim()) {
    clientData.company_size = normalizeClientCompanySize(restClientData.company_size);
  }
  if (resolvedAvatarUrl) {
    clientData.avatar_url = resolvedAvatarUrl;
  }

  // Persist structured JSON metadata AND populate company_description so Company Profile shows onboarding text
  clientData.hiring_requirements = JSON.stringify(updatedMeta);
  if (descriptionText) {
    clientData.company_description = descriptionText;
  } else if (hiringText) {
    clientData.company_description = hiringText;
  }

  const effectiveProfile = {
    full_name: (clientData.full_name as string | undefined) ?? existing?.full_name,
    company_name: (clientData.company_name as string | undefined) ?? existing?.company_name,
    company_website:
      clientData.company_website !== undefined
        ? (clientData.company_website as string)
        : existing?.company_website,
    company_description:
      clientData.company_description !== undefined
        ? (clientData.company_description as string)
        : existing?.company_description,
    industry: (clientData.industry as string | undefined) ?? existing?.industry,
    country:
      clientData.country !== undefined ? (clientData.country as string) : existing?.country,
    timezone:
      clientData.timezone !== undefined ? (clientData.timezone as string) : existing?.timezone,
  };
  clientData.profile_completion = calculateClientProfileCompletion(
    effectiveProfile,
    updatedMeta
  ).score;

  if (existing) {
    const { error } = await adminClient
      .from("client_profiles")
      .update(clientData)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await adminClient.from("client_profiles").insert({
      user_id: user.id,
      full_name:
        (clientData.full_name as string | undefined) ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Client",
      ...clientData,
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/onboarding");
  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/client/profile");
  return { error: null, avatarUrl: resolvedAvatarUrl || existing?.avatar_url || null };
}

export async function completeOnboarding(explicitRole?: "client" | "freelancer") {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No authenticated user found. Please log in." };
  }

  // Fetch or resolve user role using adminClient to avoid RLS recursion
  const { data: existingUser } = await adminClient
    .from("users")
    .select("id, role, onboarding_completed, profile_status")
    .eq("id", user.id)
    .maybeSingle();

  const finalRole = explicitRole || existingUser?.role || "client";

  // Enforce mandatory verification document upload before queuing for Super Admin review
  if (existingUser?.profile_status !== "active") {
    if (finalRole === "client") {
      const [{ data: clientDocSetting }, { data: cpDocRow }] = await Promise.all([
        adminClient
          .from("platform_settings")
          .select("value_json")
          .eq("key", `verification_doc:client:${user.id}`)
          .maybeSingle(),
        adminClient
          .from("client_profiles")
          .select("hiring_requirements")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);
      const metaDoc = parseHiringMetadata(cpDocRow?.hiring_requirements).verification_doc;
      const hasClientDoc = Boolean(clientDocSetting?.value_json?.path || metaDoc?.path);
      if (!hasClientDoc) {
        return {
          error:
            "Business verification document is required. Please upload your incorporation certificate, GST/tax document, or corporate proof to submit.",
        };
      }
    } else if (finalRole === "freelancer") {
      const { data: flDocSetting } = await adminClient
        .from("platform_settings")
        .select("value_json")
        .eq("key", `verification_doc:freelancer:${user.id}`)
        .maybeSingle();
      if (!flDocSetting?.value_json?.path) {
        return {
          error:
            "Government-issued identity document is required. Please upload your Passport, National ID, or Driver's License to submit.",
        };
      }
    }
  }

  const nextProfileStatus =
    existingUser?.profile_status === "active"
      ? "active"
      : existingUser?.profile_status === "suspended" || existingUser?.profile_status === "banned"
      ? existingUser.profile_status
      : "pending_verification";

  // Mark onboarding complete and queue user for Super Admin verification (unless already active)
  const { error: userError } = await adminClient.from("users").upsert(
    {
      id: user.id,
      email: user.email,
      role: finalRole,
      onboarding_completed: true,
      profile_status: nextProfileStatus,
      onboarding_step: 99,
      is_active: true,
    },
    { onConflict: "id" }
  );

  if (userError) {
    console.error("Failed to update users table in completeOnboarding:", userError);
    return { error: userError.message };
  }

  let displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "User";

  if (finalRole === "client") {
    // Ensure client profile exists and enters Super Admin verification queue
    const { data: existingProfile } = await adminClient
      .from("client_profiles")
      .select("id, full_name, company_name, company_website, company_description, industry, country, timezone, hiring_requirements, business_verification_status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingProfile) {
      const initialName =
        user.user_metadata?.full_name || user.email?.split("@")[0] || "Client";
      displayName = initialName;
      const initialScore = calculateClientProfileCompletion({ full_name: initialName }).score;
      await adminClient.from("client_profiles").insert({
        user_id: user.id,
        full_name: initialName,
        profile_completion: initialScore,
        business_verification_status: nextProfileStatus === "active" ? "verified" : "pending",
      });
    } else {
      displayName = existingProfile.company_name || existingProfile.full_name || displayName;
      const currentScore = calculateClientProfileCompletion(existingProfile).score;
      const nextBizStatus =
        existingProfile.business_verification_status === "verified"
          ? "verified"
          : "pending";
      await adminClient
        .from("client_profiles")
        .update({
          profile_completion: currentScore,
          business_verification_status: nextBizStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
    }
  } else {
    // Ensure freelancer profile exists and enters Super Admin verification queue
    const { data: existingProfile } = await adminClient
      .from("freelancer_profiles")
      .select("id, full_name, professional_headline, bio, hourly_rate, country, timezone, languages, identity_verification_status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingProfile) {
      const fullName =
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Freelancer";
      displayName = fullName;
      const slug = `${generateSlug(fullName)}-${user.id.substring(0, 8)}`;
      const completion = calculateFreelancerProfileCompletion({ full_name: fullName }).score;
      await adminClient.from("freelancer_profiles").insert({
        user_id: user.id,
        full_name: fullName,
        profile_completion: completion,
        profile_url_slug: slug,
        identity_verification_status: nextProfileStatus === "active" ? "verified" : "pending",
      });
    } else {
      displayName = existingProfile.full_name || displayName;
      const [skillsRes, expRes, eduRes, portRes] = await Promise.all([
        adminClient.from("freelancer_skills").select("id").eq("freelancer_id", existingProfile.id),
        adminClient.from("work_experience").select("id").eq("freelancer_id", existingProfile.id),
        adminClient.from("education").select("id").eq("freelancer_id", existingProfile.id),
        adminClient.from("portfolios").select("id, title, skills, description").eq("freelancer_id", existingProfile.id),
      ]);

      const completion = calculateFreelancerProfileCompletion(existingProfile, {
        skills: skillsRes.data || [],
        experiences: expRes.data || [],
        education: eduRes.data || [],
        portfolio: (portRes.data || []).filter(isGenuinePortfolioProject),
        languages: Array.isArray(existingProfile?.languages) ? existingProfile.languages : [],
      }).score;

      const nextIdStatus =
        existingProfile.identity_verification_status === "verified"
          ? "verified"
          : "pending";

      await adminClient
        .from("freelancer_profiles")
        .update({
          profile_completion: completion,
          identity_verification_status: nextIdStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
    }
  }

  // Notify administrators of new onboarding submission awaiting review
  if (nextProfileStatus === "pending_verification") {
    try {
      const { data: admins = [] } = await adminClient
        .from("users")
        .select("id")
        .eq("role", "admin");

      if (admins && admins.length > 0) {
        await adminClient.from("notifications").insert(
          admins.map((a: any) => ({
            user_id: a.id,
            type: "new_message",
            title: `New ${finalRole === "client" ? "Client" : "Freelancer"} Verification Request`,
            message: `${displayName} (${user.email}) completed onboarding and is awaiting Super Admin review.`,
            action_url: "/super-admin/verifications",
            is_read: false,
          }))
        );
      }
    } catch {
      // Non-blocking notification
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/dashboard/client", "layout");
  revalidatePath("/dashboard/freelancer", "layout");
  revalidatePath("/onboarding", "layout");
  revalidatePath("/pending-review");
  revalidatePath("/super-admin/verifications");
  revalidatePath("/super-admin");
  return { error: null, role: finalRole, profileStatus: nextProfileStatus };
}

export async function addFreelancerSkills(skillIds: string[]) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: null };

  const { data: profile } = await adminClient
    .from("freelancer_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!profile) return { error: "Profile not found" };

  await adminClient
    .from("freelancer_skills")
    .delete()
    .eq("freelancer_id", profile.id);

  if (skillIds.length > 0) {
    const inserts = skillIds.map((skill_id) => ({
      freelancer_id: profile.id,
      skill_id,
    }));
    const { error } = await adminClient.from("freelancer_skills").insert(inserts);
    if (error) return { error: error.message };
  }

  // Recalculate profile completion after skills update
  const { data: fullProfile } = await adminClient
    .from("freelancer_profiles")
    .select("*")
    .eq("id", profile.id)
    .maybeSingle();

  if (fullProfile) {
    const [skillsRes, expRes, eduRes, portRes] = await Promise.all([
      adminClient.from("freelancer_skills").select("id").eq("freelancer_id", profile.id),
      adminClient.from("work_experience").select("id").eq("freelancer_id", profile.id),
      adminClient.from("education").select("id").eq("freelancer_id", profile.id),
      adminClient.from("portfolios").select("id, title, skills, description").eq("freelancer_id", profile.id),
    ]);

    const completion = calculateFreelancerProfileCompletion(fullProfile, {
      skills: skillsRes.data || [],
      experiences: expRes.data || [],
      education: eduRes.data || [],
      portfolio: (portRes.data || []).filter(isGenuinePortfolioProject),
      languages: Array.isArray(fullProfile.languages) ? fullProfile.languages : [],
    }).score;

    await adminClient
      .from("freelancer_profiles")
      .update({ profile_completion: completion })
      .eq("id", profile.id);
  }

  revalidatePath("/dashboard/freelancer");
  revalidatePath("/dashboard/freelancer/profile");
  return { error: null };
}

export async function getCurrentUserProfile() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, profile: null };

  const { data: profile } = await adminClient
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return { user, profile };
}

export async function getClientOnboardingData() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: userRecord } = await adminClient
    .from("users")
    .select("onboarding_step, onboarding_completed, role")
    .eq("id", user.id)
    .maybeSingle();

  const { data: profile } = await adminClient
    .from("client_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: docSetting } = await adminClient
    .from("platform_settings")
    .select("value_json")
    .eq("key", `verification_doc:client:${user.id}`)
    .maybeSingle();

  const meta = parseHiringMetadata(profile?.hiring_requirements);
  const storedDoc = meta.verification_doc || docSetting?.value_json || null;

  return {
    fullName: profile?.full_name || user.user_metadata?.full_name || "",
    avatarUrl: profile?.avatar_url || user.user_metadata?.avatar_url || "",
    phone: meta.phone || "",
    companyName: profile?.company_name || "",
    companyWebsite: profile?.company_website || "",
    industry: normalizeClientIndustry(profile?.industry),
    companySize: normalizeClientCompanySize(profile?.company_size),
    hiringRequirements: meta.hiring_summary || profile?.company_description || "",
    country: profile?.country || "",
    timezone: profile?.timezone || "",
    businessDocUploaded: Boolean(storedDoc?.fileName),
    uploadedDocName: storedDoc?.fileName || "",
    uploadedDocSize: storedDoc?.fileSize || "",
    currentStep:
      userRecord?.onboarding_step &&
      userRecord.onboarding_step > 0 &&
      userRecord.onboarding_step <= 9
        ? userRecord.onboarding_step
        : 1,
  };
}

export async function getFreelancerOnboardingData() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: userRecord } = await adminClient
    .from("users")
    .select("onboarding_step, onboarding_completed, role")
    .eq("id", user.id)
    .maybeSingle();

  const { data: profile } = await adminClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  let skills: string[] = [];
  let experiences: Array<{ id?: string; company: string; role: string; period: string; description: string }> = [];
  let education: Array<{ id?: string; institution: string; degree: string; year: string }> = [];
  let portfolio: Array<{ id?: string; title: string; url: string; description: string }> = [];

  if (profile?.id) {
    const { data: skillRows } = await adminClient
      .from("freelancer_skills")
      .select("skills(name)")
      .eq("freelancer_id", profile.id);
    if (skillRows) {
      skills = skillRows.map((r: any) => r.skills?.name).filter(Boolean);
    }

    const { data: expRows } = await adminClient
      .from("work_experience")
      .select("*")
      .eq("freelancer_id", profile.id)
      .order("created_at", { ascending: true });
    if (expRows) {
      experiences = expRows.map((r: any) => ({
        id: r.id,
        company: r.company_name,
        role: r.job_title,
        period: r.is_current ? "Present" : r.start_date || "",
        description: r.description || "",
      }));
    }

    const { data: eduRows } = await adminClient
      .from("education")
      .select("*")
      .eq("freelancer_id", profile.id)
      .order("created_at", { ascending: true });
    if (eduRows) {
      education = eduRows.map((r: any) => ({
        id: r.id,
        institution: r.institution_name,
        degree: r.degree,
        year: r.end_year ? String(r.end_year) : r.start_year ? String(r.start_year) : "",
      }));
    }

    const { data: portRows } = await adminClient
      .from("portfolios")
      .select("*")
      .eq("freelancer_id", profile.id)
      .order("created_at", { ascending: true });
    if (portRows) {
      portfolio = portRows
        .filter((r: any) => isGenuinePortfolioProject(r))
        .map((r: any) => ({
          id: r.id,
          title: r.title,
          url: r.project_url || "",
          description: r.description || "",
        }));
    }
  }

  // Calculate dynamic completion score from authoritative records
  const completionResult = calculateFreelancerProfileCompletion(profile, {
    skills,
    experiences,
    education,
    portfolio,
    languages: Array.isArray(profile?.languages) ? profile.languages : [],
  });
  const completionScore = completionResult.score;

  // Sync with database if needed
  if (profile?.id && profile.profile_completion !== completionScore) {
    await adminClient
      .from("freelancer_profiles")
      .update({ profile_completion: completionScore })
      .eq("id", profile.id);
  }

  const { data: flDocSetting } = await adminClient
    .from("platform_settings")
    .select("value_json")
    .eq("key", `verification_doc:freelancer:${user.id}`)
    .maybeSingle();
  const storedFlDoc = flDocSetting?.value_json || null;

  return {
    fullName: profile?.full_name || user.user_metadata?.full_name || "",
    avatarUrl: profile?.avatar_url || "",
    headline: profile?.professional_headline || "",
    bio: profile?.bio || "",
    hourlyRate: profile?.hourly_rate !== null && profile?.hourly_rate !== undefined ? Number(profile.hourly_rate) : "",
    preferredCurrency: profile?.preferred_currency || "USD",
    country: profile?.country || "",
    timezone: profile?.timezone || "",
    languages: Array.isArray(profile?.languages) ? profile.languages : [],
    identityVerificationStatus: profile?.identity_verification_status || "unverified",
    completionScore,
    missingFields: completionResult.missingFields,
    identityDocUploaded: Boolean(storedFlDoc?.fileName),
    uploadedIdDocName: storedFlDoc?.fileName || "",
    uploadedIdDocSize: storedFlDoc?.fileSize || "",
    skills,
    experiences,
    education,
    portfolio,
    currentStep:
      userRecord?.onboarding_step &&
      userRecord.onboarding_step > 0 &&
      userRecord.onboarding_step <= 10
        ? userRecord.onboarding_step
        : 1,
  };
}

/**
 * Loads authentic database profile data for the Freelancer Edit Profile route
 */
export async function getFreelancerProfileForEdit() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await adminClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) return null;

  let skills: string[] = [];
  let experiences: Array<{ id?: string; company: string; role: string; period: string; description: string }> = [];
  let education: Array<{ id?: string; institution: string; degree: string; year: string }> = [];
  let portfolio: Array<{ id?: string; title: string; url: string; description: string }> = [];

  const [skillRows, expRows, eduRows, portRows] = await Promise.all([
    adminClient
      .from("freelancer_skills")
      .select("skills(name)")
      .eq("freelancer_id", profile.id),
    adminClient
      .from("work_experience")
      .select("*")
      .eq("freelancer_id", profile.id)
      .order("created_at", { ascending: true }),
    adminClient
      .from("education")
      .select("*")
      .eq("freelancer_id", profile.id)
      .order("created_at", { ascending: true }),
    adminClient
      .from("portfolios")
      .select("*")
      .eq("freelancer_id", profile.id)
      .order("created_at", { ascending: true }),
  ]);

  if (skillRows.data) {
    skills = skillRows.data.map((r: any) => r.skills?.name).filter(Boolean);
  }
  if (expRows.data) {
    experiences = expRows.data.map((r: any) => ({
      id: r.id,
      company: r.company_name,
      role: r.job_title,
      period: r.is_current ? "Present" : r.start_date || "",
      description: r.description || "",
    }));
  }
  if (eduRows.data) {
    education = eduRows.data.map((r: any) => ({
      id: r.id,
      institution: r.institution_name,
      degree: r.degree,
      year: r.end_year ? String(r.end_year) : r.start_year ? String(r.start_year) : "",
    }));
  }
  if (portRows.data) {
    portfolio = portRows.data
      .filter((r: any) => isGenuinePortfolioProject(r))
      .map((r: any) => ({
        id: r.id,
        title: r.title,
        url: r.project_url || "",
        description: r.description || "",
      }));
  }

  return {
    id: profile.id,
    fullName: profile.full_name || user.user_metadata?.full_name || "",
    avatarUrl: profile.avatar_url || "",
    professionalHeadline: profile.professional_headline || "",
    bio: profile.bio || "",
    hourlyRate: profile.hourly_rate !== null && profile.hourly_rate !== undefined ? Number(profile.hourly_rate) : null,
    preferredCurrency: profile.preferred_currency || "USD",
    country: profile.country || "",
    timezone: profile.timezone || "",
    languages: Array.isArray(profile.languages) ? profile.languages : [],
    skills,
    experiences,
    education,
    portfolio,
    profileCompletion: profile.profile_completion || 0,
    identityVerificationStatus: profile.identity_verification_status || "unverified",
  };
}

/**
 * Saves and validates full freelancer profile edits without resetting onboarding or recreating profiles
 */
export async function saveFreelancerFullProfile(data: {
  fullName: string;
  professionalHeadline: string;
  bio: string;
  country: string;
  timezone: string;
  hourlyRate: number | null;
  preferredCurrency: string;
  languages: string[];
  skills: string[];
  experiences: Array<{
    id?: string;
    company: string;
    role: string;
    period?: string;
    description?: string;
  }>;
  education?: Array<{
    id?: string;
    institution: string;
    degree: string;
    year?: string;
  }>;
  portfolio: Array<{
    id?: string;
    title: string;
    url: string;
    description?: string;
  }>;
  avatarUrl?: string;
}) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to update profile." };
  }

  const { data: profile } = await adminClient
    .from("freelancer_profiles")
    .select("id, profile_url_slug")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) {
    return { error: "Freelancer profile record not found." };
  }

  // 1. Validate required fields
  if (!data.fullName || data.fullName.trim().length < 2) {
    return { error: "Please enter your legal or professional name." };
  }
  if (!data.professionalHeadline || data.professionalHeadline.trim().length < 3) {
    return { error: "Please enter your professional headline / title." };
  }
  if (!data.country || !data.country.trim()) {
    return { error: "Please select your country of residence." };
  }
  if (!data.timezone || !data.timezone.trim()) {
    return { error: "Please select your working timezone." };
  }
  if (data.hourlyRate !== null && data.hourlyRate !== undefined) {
    const rateNum = Number(data.hourlyRate);
    if (isNaN(rateNum) || rateNum < 0) {
      return { error: "Hourly rate must be a valid non-negative number." };
    }
  }

  // 2. Calculate dynamic profile completion score
  const completionResult = calculateFreelancerProfileCompletion(
    {
      full_name: data.fullName.trim(),
      professional_headline: data.professionalHeadline.trim(),
      bio: data.bio?.trim() || "",
      hourly_rate: data.hourlyRate,
      country: data.country.trim(),
      timezone: data.timezone.trim(),
      languages: data.languages || [],
    },
    {
      skills: data.skills || [],
      experiences: data.experiences || [],
      education: data.education || [],
      portfolio: data.portfolio || [],
      languages: data.languages || [],
    }
  );

  // 3. Prepare payload for freelancer_profiles
  const profilePayload: Record<string, any> = {
    full_name: data.fullName.trim(),
    professional_headline: data.professionalHeadline.trim(),
    bio: data.bio?.trim() || "",
    country: data.country.trim(),
    timezone: data.timezone.trim(),
    hourly_rate: data.hourlyRate !== null && data.hourlyRate !== undefined ? Number(data.hourlyRate) : null,
    preferred_currency: data.preferredCurrency || "USD",
    languages: Array.isArray(data.languages) ? data.languages : [],
    profile_completion: completionResult.score,
    updated_at: new Date().toISOString(),
  };

  const safeAvatar =
    typeof data.avatarUrl === "string" &&
    data.avatarUrl.length < 500 &&
    !data.avatarUrl.startsWith("data:")
      ? data.avatarUrl
      : undefined;

  if (safeAvatar) {
    profilePayload.avatar_url = safeAvatar;
  }

  const { error: profileErr } = await adminClient
    .from("freelancer_profiles")
    .update(profilePayload)
    .eq("id", profile.id);

  if (profileErr) {
    return { error: profileErr.message };
  }

  // 4. Persist Technical Skills
  if (Array.isArray(data.skills)) {
    await adminClient
      .from("freelancer_skills")
      .delete()
      .eq("freelancer_id", profile.id);

    for (const skillName of data.skills) {
      if (!skillName || typeof skillName !== "string" || !skillName.trim()) continue;
      const cleanName = skillName.trim();
      const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

      let { data: skillRecord } = await adminClient
        .from("skills")
        .select("id")
        .eq("name", cleanName)
        .maybeSingle();

      if (!skillRecord) {
        const { data: createdSkill } = await adminClient
          .from("skills")
          .insert({
            name: cleanName,
            slug: slug || "skill-" + Date.now(),
            category: "General",
          })
          .select("id")
          .single();
        skillRecord = createdSkill;
      }

      if (skillRecord?.id) {
        await adminClient.from("freelancer_skills").insert({
          freelancer_id: profile.id,
          skill_id: skillRecord.id,
          level: "intermediate",
        });
      }
    }
  }

  // 5. Persist Work Experience
  if (Array.isArray(data.experiences)) {
    await adminClient
      .from("work_experience")
      .delete()
      .eq("freelancer_id", profile.id);

    for (const exp of data.experiences) {
      if (!exp.company || !exp.role) continue;
      await adminClient.from("work_experience").insert({
        freelancer_id: profile.id,
        company_name: String(exp.company).trim(),
        job_title: String(exp.role).trim(),
        description: exp.description ? String(exp.description).trim() : null,
        start_date: new Date().toISOString().split("T")[0],
        is_current: exp.period ? String(exp.period).toLowerCase().includes("present") : true,
      });
    }
  }

  // 6. Persist Education
  if (Array.isArray(data.education)) {
    await adminClient
      .from("education")
      .delete()
      .eq("freelancer_id", profile.id);

    for (const edu of data.education) {
      if (!edu.institution || !edu.degree) continue;
      const yearNum = parseInt(String(edu.year), 10);
      await adminClient.from("education").insert({
        freelancer_id: profile.id,
        institution_name: String(edu.institution).trim(),
        degree: String(edu.degree).trim(),
        start_year: isNaN(yearNum) ? null : yearNum,
        end_year: isNaN(yearNum) ? null : yearNum,
      });
    }
  }

  // 7. Persist Portfolio Projects (Strictly separating from proposal templates and services)
  if (Array.isArray(data.portfolio)) {
    const { data: existingRows } = await adminClient
      .from("portfolios")
      .select("id, title, skills, description")
      .eq("freelancer_id", profile.id);

    const portfolioIdsToDelete = (existingRows || [])
      .filter((r: any) => isGenuinePortfolioProject(r))
      .map((r: any) => r.id);

    if (portfolioIdsToDelete.length > 0) {
      await adminClient
        .from("portfolios")
        .delete()
        .in("id", portfolioIdsToDelete);
    }

    for (const item of data.portfolio) {
      if (!item.title || !String(item.title).trim()) continue;
      if (!isGenuinePortfolioProject(item)) continue;
      await adminClient.from("portfolios").insert({
        freelancer_id: profile.id,
        title: String(item.title).trim(),
        project_url: item.url ? String(item.url).trim() : "",
        description: item.description ? String(item.description).trim() : null,
        skills: ["portfolio:project"],
      });
    }
  }

  // 8. Revalidate routes
  revalidatePath("/dashboard/freelancer/profile");
  revalidatePath("/dashboard/freelancer/profile/edit");
  revalidatePath("/dashboard/freelancer");
  revalidatePath(`/freelancers/${profile.id}`);

  return { success: true, error: null };
}
