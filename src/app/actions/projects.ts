"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { projectSchema } from "@/lib/validations";
import { generateSlug } from "@/lib/utils";
import type { ProjectStatus } from "@/types";
import {
  isSampleProject,
  isTestProject,
  isEligibleMarketplaceProject,
  cleanProjectDescription,
  applyEligibleProjectsFilter,
} from "@/lib/marketplace/projectEligibility";
import {
  EXCLUDED_DEMO_FREELANCER_PROFILE_IDS,
  EXCLUDED_DEMO_FREELANCER_USER_IDS,
  isExcludedDemoFreelancer,
  isExcludedDemoProject,
  isExcludedDemoReview,
} from "@/lib/marketplace/demoExclusions";
import { getBulkFreelancerCredentials } from "@/app/actions/assessments";
import { getFreelancerBidSummary } from "@/app/actions/bids";
import { convertCurrency } from "@/lib/currency";

const LEGACY_FREELANCER_MAP: Record<string, string> = {
  "fl-1": "ebf37446-3ad0-4cbd-b634-69c61ac2b436",
  "fl-2": "71fe2d28-970f-4715-b3df-694e416a9524",
  "fl-3": "ae7124e7-41e1-4f42-a848-341de7bae2ce",
  "fl-4": "cd71c9e7-ce85-477e-9736-7c8e7e435769",
  "fl-5": "e59fc731-9531-4b7d-954c-01c6364cf1c0",
};

export async function getFreelancerProfileById(identifier: string) {
  if (!identifier) return { error: "No freelancer identifier provided", data: null };
  const adminClient = (await createAdminClient()) as any;

  let targetId = identifier.trim();
  if (LEGACY_FREELANCER_MAP[targetId]) {
    targetId = LEGACY_FREELANCER_MAP[targetId];
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
  if (!isUuid) {
    return { error: "Invalid freelancer identifier format", data: null };
  }

  const { data: profile, error } = await adminClient
    .from("freelancer_profiles")
    .select(`
      id,
      user_id,
      full_name,
      avatar_url,
      professional_headline,
      bio,
      hourly_rate,
      preferred_currency,
      country,
      rating,
      review_count,
      total_projects_completed,
      identity_verification_status
    `)
    .or(`id.eq.${targetId},user_id.eq.${targetId}`)
    .maybeSingle();

  if (
    error ||
    !profile ||
    isExcludedDemoFreelancer({ profileId: profile.id, userId: profile.user_id })
  ) {
    return { error: "Freelancer profile not found in database", data: null };
  }

  const { data: userRow } = await adminClient
    .from("users")
    .select("role, profile_status, is_active")
    .eq("id", profile.user_id)
    .maybeSingle();

  if (
    !userRow ||
    userRow.role !== "freelancer" ||
    userRow.profile_status !== "active" ||
    userRow.is_active === false
  ) {
    return { error: "Freelancer profile not found in database", data: null };
  }

  const { data: realReviewRows = [] } = await adminClient
    .from("reviews")
    .select("id, rating, reviewer_id, reviewee_id")
    .eq("reviewee_id", profile.user_id)
    .eq("is_public", true);

  const eligibleReviews = (realReviewRows || []).filter(
    (r: any) =>
      !isExcludedDemoReview({
        reviewId: r.id,
        reviewerId: r.reviewer_id,
        revieweeId: r.reviewee_id,
      })
  );
  const genuineReviewCount = eligibleReviews.length;
  const genuineRating =
    genuineReviewCount > 0
      ? Number(
          (
            eligibleReviews.reduce((acc: number, r: any) => acc + Number(r.rating || 0), 0) /
            genuineReviewCount
          ).toFixed(2)
        )
      : 0;

  // Fetch verified skills
  const { data: skillRows } = await adminClient
    .from("freelancer_skills")
    .select("skills(name)")
    .eq("freelancer_id", profile.id);

  const skills = (skillRows || [])
    .map((r: any) => r.skills?.name)
    .filter(Boolean);

  return {
    error: null,
    data: {
      id: profile.id,
      userId: profile.user_id,
      name: profile.full_name,
      avatarUrl: profile.avatar_url,
      headline: profile.professional_headline,
      bio: profile.bio,
      hourlyRate: profile.hourly_rate,
      currency: profile.preferred_currency || "USD",
      rating: genuineRating,
      reviewCount: genuineReviewCount,
      completedProjects: profile.total_projects_completed || 0,
      country: profile.country || "Global",
      isVerified: profile.identity_verification_status === "verified",
      skills,
    },
  };
}

export interface PublicFreelancerDirectoryItem {
  id: string;
  userId: string;
  name: string;
  headline: string;
  bio: string;
  country: string;
  hourlyRate: number | null;
  currency: string;
  rating: number;
  reviewCount: number;
  completedProjects: number;
  skills: string[];
  isIdentityVerified: boolean;
  credentials: Array<{
    certificateId: string;
    skillName: string;
    score: number;
    grade: string;
    status: string;
    issuedAt: string;
  }>;
}

/**
 * Fetches genuine, admin-approved freelancers from Supabase.
 * Strictly excludes seeded/demo/test accounts via explicit UUID lists (no email domain matching).
 */
export async function getPublicVerifiedFreelancers(): Promise<PublicFreelancerDirectoryItem[]> {
  const adminClient = (await createAdminClient()) as any;

  const { data: activeUsers = [] } = await adminClient
    .from("users")
    .select("id")
    .eq("role", "freelancer")
    .eq("profile_status", "active")
    .eq("is_active", true);

  const activeUserIds = (activeUsers || [])
    .map((u: any) => u.id)
    .filter((uid: string) => !EXCLUDED_DEMO_FREELANCER_USER_IDS.includes(uid));

  if (activeUserIds.length === 0) {
    return [];
  }

  const { data: profiles = [] } = await adminClient
    .from("freelancer_profiles")
    .select(`
      id,
      user_id,
      full_name,
      professional_headline,
      bio,
      country,
      hourly_rate,
      preferred_currency,
      total_projects_completed,
      identity_verification_status,
      skills
    `)
    .in("user_id", activeUserIds);

  const validProfiles = (profiles || []).filter(
    (p: any) => !isExcludedDemoFreelancer({ profileId: p.id, userId: p.user_id })
  );

  if (validProfiles.length === 0) {
    return [];
  }

  const userIds = validProfiles.map((p: any) => p.user_id);
  const [certMap, reviewsRes] = await Promise.all([
    getBulkFreelancerCredentials(userIds),
    adminClient
      .from("reviews")
      .select("id, rating, reviewer_id, reviewee_id")
      .in("reviewee_id", userIds)
      .eq("is_public", true),
  ]);

  const reviewsByUser = new Map<string, number[]>();
  (reviewsRes.data || []).forEach((r: any) => {
    if (
      isExcludedDemoReview({
        reviewId: r.id,
        reviewerId: r.reviewer_id,
        revieweeId: r.reviewee_id,
      })
    ) {
      return;
    }
    const existing = reviewsByUser.get(r.reviewee_id) || [];
    existing.push(Number(r.rating || 0));
    reviewsByUser.set(r.reviewee_id, existing);
  });

  return validProfiles.map((p: any) => {
    const userRatings = reviewsByUser.get(p.user_id) || [];
    const reviewCount = userRatings.length;
    const rating =
      reviewCount > 0
        ? Number((userRatings.reduce((a, b) => a + b, 0) / reviewCount).toFixed(2))
        : 0;
    const skills = Array.isArray(p.skills)
      ? p.skills.filter((s: any) => typeof s === "string" && !s.startsWith("template:") && !s.startsWith("service:"))
      : [];

    return {
      id: p.id,
      userId: p.user_id,
      name: p.full_name || "Specialist",
      headline: p.professional_headline || "Independent Specialist",
      bio: p.bio || "",
      country: p.country || "Global",
      hourlyRate: p.hourly_rate !== null ? Number(p.hourly_rate) : null,
      currency: p.preferred_currency || "USD",
      rating,
      reviewCount,
      completedProjects: Number(p.total_projects_completed || 0),
      skills,
      isIdentityVerified: p.identity_verification_status === "verified",
      credentials: certMap[p.user_id] || [],
    };
  });
}

export async function createProject(formData: {
  title: string;
  description: string;
  category_id: string;
  project_type: "fixed" | "hourly";
  budget_min?: number;
  budget_max?: number;
  currency: string;
  experience_level: "entry" | "intermediate" | "expert";
  deadline?: string;
  visibility: string;
  freelancers_required: number;
  skills: string[];
  invited_freelancer_id?: string | null;
  invitation_message?: string;
}) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  try {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Your session expired. Please sign in again to publish your project.", data: null };
  }

  const trimmedTitle = (formData.title || "").trim();
  const trimmedDescription = (formData.description || "").trim();
  if (trimmedTitle.length < 10) {
    return { error: "Project title must be at least 10 characters.", data: null };
  }
  if (trimmedDescription.length < 50) {
    return { error: "Project description must be at least 50 characters.", data: null };
  }
  const safeBudgetMin =
    formData.budget_min !== undefined && Number.isFinite(Number(formData.budget_min))
      ? Number(formData.budget_min)
      : null;
  const safeBudgetMax =
    formData.budget_max !== undefined && Number.isFinite(Number(formData.budget_max))
      ? Number(formData.budget_max)
      : null;

  if (safeBudgetMin !== null && safeBudgetMax !== null && safeBudgetMin > safeBudgetMax) {
    return { error: "Minimum budget cannot exceed maximum budget.", data: null };
  }

  // Fetch client profile for the authenticated user
  let { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id, full_name, company_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile?.id) {
    // Check if user is a client using adminClient to avoid RLS recursion
    const { data: userRecord } = await adminClient
      .from("users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (userRecord?.role !== "client" && userRecord?.role !== "admin") {
      return {
        error: "Unauthorized: Only registered hiring clients can post projects.",
        data: null,
      };
    }

    // Auto-initialize client profile if user is a client
    const { data: newProfile, error: profileErr } = await adminClient
      .from("client_profiles")
      .insert({
        user_id: user.id,
        full_name:
          user.user_metadata?.full_name || user.email?.split("@")[0] || "Client",
      })
      .select("id, full_name, company_name")
      .single();

    if (profileErr || !newProfile) {
      return {
        error: "Failed to locate client profile. Please complete onboarding.",
        data: null,
      };
    }
    clientProfile = newProfile;
  }

  const clientId = clientProfile.id;

  // Resolve category UUID if a slug was passed (e.g. 'web-development')
  let categoryId: string | null = formData.category_id;
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      categoryId
    );

  if (!isUuid) {
    const { data: cat } = await adminClient
      .from("categories")
      .select("id")
      .eq("slug", categoryId)
      .maybeSingle();
    if (cat?.id) {
      categoryId = cat.id;
    } else {
      // Default fallback to first active category or null
      const { data: firstCat } = await adminClient
        .from("categories")
        .select("id")
        .limit(1)
        .maybeSingle();
      categoryId = firstCat?.id || null;
    }
  }

  const slug = `${generateSlug(formData.title)}-${Date.now()}`;

  const { data: project, error } = await adminClient
    .from("projects")
    .insert({
      client_id: clientId,
      title: trimmedTitle,
      description: trimmedDescription,
      category_id: categoryId,
      project_type: formData.project_type,
      budget_min: safeBudgetMin,
      budget_max: safeBudgetMax,
      currency: formData.currency || "USD",
      experience_level: formData.experience_level,
      deadline: formData.deadline || null,
      visibility: formData.visibility || "public",
      freelancers_required: formData.freelancers_required || 1,
      slug,
      status: "published",
      proposal_count: 0,
      published_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error("Failed to insert project:", error);
    return { error: error.message, data: null };
  }

  // Handle skills insertion into project_skills (non-blocking)
  if (project?.id && Array.isArray(formData.skills) && formData.skills.length > 0) {
    try {
      const normalizedSkills = Array.from(
        new Set(
          formData.skills
            .flatMap((s) => String(s || "").split(","))
            .map((s) => s.trim())
            .filter(Boolean)
        )
      ).slice(0, 25);

      for (const cleanName of normalizedSkills) {
        const skillSlug = generateSlug(cleanName);
        if (!skillSlug) continue;

        let skillId: string | null = null;
        const { data: existingSkill } = await adminClient
          .from("skills")
          .select("id")
          .eq("slug", skillSlug)
          .maybeSingle();

        if (existingSkill?.id) {
          skillId = existingSkill.id;
        } else {
          const { data: newSkill } = await adminClient
            .from("skills")
            .insert({
              name: cleanName,
              slug: skillSlug,
              category: "General",
            })
            .select("id")
            .maybeSingle();
          skillId = newSkill?.id || null;
        }

        if (skillId) {
          await adminClient
            .from("project_skills")
            .upsert(
              { project_id: project.id, skill_id: skillId },
              { onConflict: "project_id,skill_id" }
            );
        }
      }
    } catch (skillErr) {
      console.error("Warning: Failed to attach skills to project:", skillErr);
    }
  }

  // Handle direct freelancer invitation if specified
  if (formData.invited_freelancer_id) {
    try {
      let candidateTarget = formData.invited_freelancer_id.trim();
      if (LEGACY_FREELANCER_MAP[candidateTarget]) {
        candidateTarget = LEGACY_FREELANCER_MAP[candidateTarget];
      }

      const { data: targetFreelancer } = await adminClient
        .from("freelancer_profiles")
        .select("id, user_id, full_name")
        .or(`id.eq.${candidateTarget},user_id.eq.${candidateTarget}`)
        .maybeSingle();

      if (targetFreelancer?.id) {
        // Record invitation in invitations table
        await adminClient.from("invitations").upsert(
          {
            project_id: project.id,
            client_id: clientId,
            freelancer_id: targetFreelancer.id,
            message:
              formData.invitation_message ||
              `Direct hiring invitation from client for project: "${formData.title}"`,
            status: "pending",
          },
          { onConflict: "project_id,freelancer_id" }
        );

        // Record notification for the freelancer
        await adminClient.from("notifications").insert({
          user_id: targetFreelancer.user_id,
          type: "invitation",
          title: `Direct Hiring Invitation: ${trimmedTitle}`,
          message: `You received a direct project invitation for "${trimmedTitle}".`,
          action_url: `/dashboard/freelancer/projects/${project.id}`,
          metadata: {
            project_id: project.id,
            client_id: clientId,
            project_title: trimmedTitle,
          },
          is_read: false,
        });

        // Initialize real conversation & message between client and freelancer
        const [p1, p2] = [user.id, targetFreelancer.user_id].sort();
        let { data: conv } = await adminClient
          .from("conversations")
          .select("id")
          .eq("participant_1", p1)
          .eq("participant_2", p2)
          .eq("project_id", project.id)
          .maybeSingle();

        const invText =
          formData.invitation_message ||
          `Direct hiring invitation from client for project: "${formData.title}"`;

        if (!conv) {
          const { data: newConv } = await adminClient
            .from("conversations")
            .insert({
              participant_1: p1,
              participant_2: p2,
              project_id: project.id,
              last_message_at: new Date().toISOString(),
              last_message_preview: invText,
              unread_count_1: p1 === targetFreelancer.user_id ? 1 : 0,
              unread_count_2: p2 === targetFreelancer.user_id ? 1 : 0,
            })
            .select()
            .single();
          conv = newConv;
        }

        if (conv?.id) {
          await adminClient.from("messages").insert({
            conversation_id: conv.id,
            sender_id: user.id,
            content: invText,
            is_read: false,
          });
        }
      }
    } catch (invErr) {
      console.error("Warning: Failed to create direct freelancer invitation:", invErr);
    }
  }

  // Update total_projects_posted in client_profiles
  try {
    const { count: projectCount } = await adminClient
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("client_id", clientId)
      .neq("status", "cancelled");

    if (typeof projectCount === "number") {
      await adminClient
        .from("client_profiles")
        .update({ total_projects_posted: projectCount })
        .eq("id", clientId);
    }
  } catch (countErr) {
    console.error("Warning: Failed to update client total_projects_posted:", countErr);
  }

  // Send admin notification email for every newly created project
  try {
    const { data: adminUsers } = await adminClient
      .from("users")
      .select("email")
      .eq("role", "admin")
      .neq("is_active", false);

    const adminEmails: string[] = (adminUsers || [])
      .map((u: any) => u.email)
      .filter(Boolean);

    if (process.env.ADMIN_NOTIFICATION_EMAIL) {
      adminEmails.push(process.env.ADMIN_NOTIFICATION_EMAIL);
    }

    if (adminEmails.length > 0 && project?.id) {
      const { sendNewProjectAdminNotificationEmail } = await import("@/lib/email/resend");
      await sendNewProjectAdminNotificationEmail({
        adminEmails,
        projectId: project.id,
        projectTitle: trimmedTitle,
        projectType: formData.project_type,
        budgetMin: safeBudgetMin ?? formData.budget_min,
        budgetMax: safeBudgetMax ?? formData.budget_max,
        currency: formData.currency || "USD",
        clientName:
          clientProfile?.full_name ||
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          "Client",
        clientCompany: clientProfile?.company_name || null,
        clientEmail: user.email || null,
        description: trimmedDescription,
      });
    }
  } catch (emailErr) {
    console.error("Warning: Failed to dispatch admin email for new project:", emailErr);
  }

  try {
    revalidatePath("/dashboard/client");
    revalidatePath("/dashboard/client/projects");
    revalidatePath("/browse-projects");
    revalidatePath("/super-admin/projects");
  } catch (revalErr) {
    console.error("Warning: Failed to revalidate paths after project creation:", revalErr);
  }

  return { error: null, data: project };
  } catch (err: any) {
    console.error("Unexpected error in createProject:", err);
    return {
      error: err?.message || "Unexpected error while publishing project. Please try again.",
      data: null,
    };
  }
}

export async function publishProject(projectId: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Authentication required" };

  // Verify ownership using adminClient
  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile) return { error: "Client profile not found" };

  const { error } = await adminClient
    .from("projects")
    .update({
      status: "published",
      published_at: new Date().toISOString(),
    })
    .eq("id", projectId)
    .eq("client_id", clientProfile.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/client/projects");
  revalidatePath("/browse-projects");
  return { error: null };
}

export async function closeProject(projectId: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Authentication required" };

  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile) return { error: "Client profile not found" };

  const { error } = await adminClient
    .from("projects")
    .update({ status: "closed" })
    .eq("id", projectId)
    .eq("client_id", clientProfile.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/client/projects");
  return { error: null };
}

export async function getProjects(filters?: {
  status?: ProjectStatus;
  category?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  projectType?: string;
  experienceLevel?: string;
  sort?: string;
}) {
  const adminClient = (await createAdminClient()) as any;

  let query = adminClient
    .from("projects")
    .select(
      `
      id,
      title,
      description,
      budget_min,
      budget_max,
      currency,
      project_type,
      experience_level,
      status,
      visibility,
      proposal_count,
      slug,
      created_at,
      categories(id, name, slug),
      client:client_id(id, company_name, country, is_verified)
    `,
      { count: "exact" }
    );

  // Apply authoritative marketplace eligibility rules server-side
  query = applyEligibleProjectsFilter(query, { allowSamples: false });

  if (filters?.search) {
    const cleanQ = filters.search.replace(/[,()[\]"'\\%;]/g, " ").trim();
    if (cleanQ) {
      query = query.or(`title.ilike.%${cleanQ}%,description.ilike.%${cleanQ}%`);
    }
  }

  if (filters?.category && filters.category !== "all") {
    query = query.eq("category_id", filters.category);
  }

  if (filters?.projectType && filters.projectType !== "all") {
    query = query.eq("project_type", filters.projectType);
  }

  if (filters?.experienceLevel && filters.experienceLevel !== "all") {
    query = query.eq("experience_level", filters.experienceLevel);
  }

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  // Sorting
  if (filters?.sort === "budget-high") {
    query = query.order("budget_max", { ascending: false, nullsFirst: false });
  } else if (filters?.sort === "budget-low") {
    query = query.order("budget_min", { ascending: true, nullsFirst: false });
  } else if (filters?.sort === "proposals") {
    query = query.order("proposal_count", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const page = Math.max(1, Number(filters?.page) || 1);
  const pageSize = Math.min(100, Math.max(20, Number(filters?.pageSize) || 50));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  query = query.range(from, to);

  const { data: rows, error, count } = await query;

  if (error) return { error: error.message, data: [], count: 0, page, pageSize };

  const sanitizedProjects = (rows || [])
    .filter((p: any) => isEligibleMarketplaceProject(p, { allowSamples: false }))
    .map((p: any) => {
      return {
        id: p.id,
        title: p.title,
        description: cleanProjectDescription(p.description),
        budget_min: p.budget_min,
        budget_max: p.budget_max,
        currency: p.currency || "USD",
        project_type: p.project_type || "fixed",
        experience_level: p.experience_level || "intermediate",
        status: p.status,
        proposal_count: p.proposal_count || 0,
        created_at: p.created_at,
        category: p.categories?.name || "General",
        categorySlug: p.categories?.slug || "general",
        is_sample: false,
        sample_badge: null,
        client: {
          id: p.client?.id || "verified-client",
          name:
            p.client?.company_name ||
            (p.client?.is_verified ? "Verified Client" : "Enterprise Client"),
          client_type: p.client?.is_verified ? "Verified Client" : "Enterprise Client",
          country: p.client?.country || "Global",
          is_verified: Boolean(p.client?.is_verified),
        },
      };
    });

  return {
    error: null,
    data: sanitizedProjects,
    count: count || 0,
    page,
    pageSize,
  };
}

export async function getProjectForProposal(projectId: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: project, error } = await adminClient
    .from("projects")
    .select(`
      id,
      title,
      description,
      budget_min,
      budget_max,
      currency,
      project_type,
      experience_level,
      status,
      visibility,
      slug,
      client_profiles:client_id (
        id,
        company_name,
        country,
        is_verified
      )
    `)
    .eq("id", projectId)
    .maybeSingle();

  if (
    error ||
    !project ||
    isExcludedDemoProject({ projectId: project.id, clientId: project.client_profiles?.id })
  ) {
    return { error: error?.message || "Project not found", data: null };
  }

  if (isTestProject(project)) {
    return { error: "This project is a test listing and is not open for proposals.", data: null };
  }

  if (isSampleProject(project)) {
    return {
      error: "This is a demonstration listing for platform exploration and cannot receive proposals.",
      data: null,
    };
  }

  if (project.status !== "published" && project.status !== "receiving_proposals") {
    return {
      error: "This project is not currently accepting proposals.",
      data: null,
    };
  }

  const isSample = false;

  // Privacy-safe client identity mapping (No email, phone, personal name, or private contact links)
  const privacySafeClient = {
    id: project.client_profiles?.id || "verified-client",
    company_name:
      project.client_profiles?.company_name ||
      (project.client_profiles?.is_verified ? "Verified Client" : "Enterprise Client"),
    client_type: project.client_profiles?.is_verified ? "Verified Client" : "Enterprise Client",
    country: project.client_profiles?.country || "Global",
    is_verified: Boolean(project.client_profiles?.is_verified),
  };

  const safeData = {
    id: project.id,
    title: project.title,
    description: cleanProjectDescription(project.description),
    budget_min: project.budget_min,
    budget_max: project.budget_max,
    currency: project.currency,
    project_type: project.project_type,
    experience_level: project.experience_level,
    status: project.status,
    is_sample: isSample,
    client_profiles: privacySafeClient,
  };

  let existingProposal: {
    id: string;
    status: string;
    bid_amount: number;
    currency: string;
    delivery_days: number;
    submitted_at: string;
  } | null = null;

  if (user) {
    const { data: flProfile } = await adminClient
      .from("freelancer_profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (flProfile?.id) {
      const { data: existingRow } = await adminClient
        .from("proposals")
        .select("id, status, bid_amount, currency, delivery_days, submitted_at")
        .eq("project_id", project.id)
        .eq("freelancer_id", flProfile.id)
        .neq("status", "withdrawn")
        .maybeSingle();

      if (existingRow) {
        existingProposal = existingRow;
      }
    }
  }

  return { error: null, data: safeData, existingProposal };
}

export async function getFreelancerProposalContext() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required", freelancer: null };
  }

  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id, full_name, identity_verification_status, preferred_currency, hourly_rate, rating, review_count")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!flProfile) {
    return { error: "Freelancer profile not found", freelancer: null };
  }

  // Fetch genuine active certificates for this user
  const { data: certs = [] } = await adminClient
    .from("certificates")
    .select("certificate_id, skill_name, score, created_at, status")
    .eq("user_id", user.id)
    .eq("status", "active");

  const isVerified = flProfile.identity_verification_status === "verified";

  return {
    error: null,
    freelancer: {
      id: flProfile.id,
      fullName: flProfile.full_name,
      verificationStatus: flProfile.identity_verification_status || "unverified",
      isVerified,
      rating: flProfile.rating,
      reviewCount: flProfile.review_count,
      preferredCurrency: flProfile.preferred_currency || "USD",
      hourlyRate: flProfile.hourly_rate,
      certificates: (certs || []).map((c: any) => ({
        certificateId: c.certificate_id,
        skillName: c.skill_name,
        score: c.score,
        createdAt: c.created_at,
      })),
    },
  };
}

export async function submitProposal(
  projectId: string,
  formData: {
    bid_amount: number;
    currency: string;
    delivery_days: number;
    cover_letter: string;
    portfolio_items?: string[];
  }
) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Authentication required to submit a proposal.",
      data: null,
    };
  }

  // Strictly enforce role check: only freelancers and admins can submit proposals
  const { data: userRecord } = await adminClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (userRecord?.role !== "freelancer" && userRecord?.role !== "admin") {
    return {
      error: "Unauthorized: Only authenticated freelancers can submit proposals.",
      data: null,
    };
  }

  // Verify project is open and not paused
  const { data: targetProject } = await adminClient
    .from("projects")
    .select("id, title, status, visibility, slug, description, budget_min, budget_max, currency, project_type")
    .eq("id", projectId)
    .maybeSingle();

  if (!targetProject) {
    return {
      error: "Project not found.",
      data: null,
    };
  }

  if (isSampleProject(targetProject)) {
    return {
      error: "This is an Early Access demonstration listing for platform exploration and cannot receive real proposals or financial escrow.",
      data: null,
    };
  }

  if (isTestProject(targetProject)) {
    return {
      error: "This project is a test listing and cannot receive proposal submissions.",
      data: null,
    };
  }

  if (targetProject.status === "paused" || targetProject.visibility === "paused") {
    return {
      error: "This project is currently paused and is not accepting new proposals.",
      data: null,
    };
  }

  if (["closed", "cancelled", "completed"].includes(targetProject.status)) {
    return {
      error: `This project is ${targetProject.status} and is not accepting new proposals.`,
      data: null,
    };
  }

  // Validation: Bid amount must be positive
  if (!formData.bid_amount || formData.bid_amount <= 0) {
    return {
      error: "Please enter a valid bid amount greater than zero.",
      data: null,
    };
  }

  // Validation: Cover letter must meet 50-character minimum
  if (!formData.cover_letter || formData.cover_letter.trim().length < 50) {
    return {
      error: "Please provide a comprehensive cover letter (at least 50 characters required).",
      data: null,
    };
  }

  // Validation: Respect project pricing model and client budget
  const projectCurrency = targetProject.currency || "USD";
  const bidCurrency = formData.currency || "USD";
  const bidInProjectCurrency = convertCurrency(formData.bid_amount, bidCurrency, projectCurrency);

  if (targetProject.project_type === "hourly") {
    // Hourly project rate check
    if (targetProject.budget_max && bidInProjectCurrency > targetProject.budget_max * 2.5) {
      return {
        error: `Your hourly rate of ${bidCurrency} ${formData.bid_amount}/hr significantly exceeds the client's stated maximum budget ($${targetProject.budget_max} ${projectCurrency}/hr). Please verify you entered an hourly rate, not a fixed project lump sum.`,
        data: null,
      };
    }
  } else {
    // Fixed price project bid check
    if (targetProject.budget_max && bidInProjectCurrency > targetProject.budget_max * 2.5) {
      return {
        error: `Your bid of ${bidCurrency} ${formData.bid_amount} exceeds the client's stated maximum budget ($${targetProject.budget_max} ${projectCurrency}) by more than 150%. Please align your proposal with the client's scope.`,
        data: null,
      };
    }
  }

  // Verify freelancer membership bid quota
  const { summary: bidSummary, error: bidErr } = await getFreelancerBidSummary();
  if (bidErr || !bidSummary) {
    return {
      error: "Failed to verify membership bid quota. Please try again.",
      data: null,
    };
  }

  if (bidSummary.availableBids < 1) {
    return {
      error: `Insufficient bid balance. You have 0 available bids on your ${bidSummary.planName} tier. Upgrade your membership or wait for monthly replenishment.`,
      data: null,
    };
  }

  let { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!flProfile?.id) {

    const { data: newProfile, error: profileErr } = await adminClient
      .from("freelancer_profiles")
      .insert({
        user_id: user.id,
        full_name:
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          "Freelancer",
      })
      .select("id")
      .single();

    if (profileErr || !newProfile) {
      return {
        error: "Failed to resolve freelancer profile. Please complete onboarding.",
        data: null,
      };
    }
    flProfile = newProfile;
  }

  // Prevent duplicate active proposals (allow re-bidding ONLY if last proposal was withdrawn)
  const { data: existing } = await adminClient
    .from("proposals")
    .select("id, status")
    .eq("project_id", projectId)
    .eq("freelancer_id", flProfile.id)
    .maybeSingle();

  if (existing && existing.status !== "withdrawn") {
    return {
      error:
        "You have already submitted an active proposal for this project. Withdraw your last proposal first before submitting a new bid.",
      data: null,
    };
  }

  const nowIso = new Date().toISOString();
  let data: any = null;
  let error: any = null;

  if (existing && existing.status === "withdrawn") {
    // Re-open the withdrawn proposal row cleanly so UNIQUE(project_id, freelancer_id) is preserved
    const updatedRes = await adminClient
      .from("proposals")
      .update({
        bid_amount: formData.bid_amount,
        currency: formData.currency || "USD",
        delivery_days: formData.delivery_days,
        cover_letter: formData.cover_letter,
        portfolio_items: formData.portfolio_items || [],
        status: "pending",
        submitted_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", existing.id)
      .select()
      .single();
    data = updatedRes.data;
    error = updatedRes.error;
  } else {
    const insertRes = await adminClient
      .from("proposals")
      .insert({
        project_id: projectId,
        freelancer_id: flProfile.id,
        bid_amount: formData.bid_amount,
        currency: formData.currency || "USD",
        delivery_days: formData.delivery_days,
        cover_letter: formData.cover_letter,
        portfolio_items: formData.portfolio_items || [],
        status: "pending",
      })
      .select()
      .single();
    data = insertRes.data;
    error = insertRes.error;
  }

  if (error) {
    return { error: error.message, data: null };
  }

  // Atomically record 1 bid deduction in ledger
  const bidDeductRef = `BID-DEDUCT-${data.id.slice(0, 8)}-${Date.now().toString().slice(-4)}`;
  await adminClient.from("transactions").insert({
    reference_id: bidDeductRef,
    type: "bid_deduction",
    status: "completed",
    amount: 1,
    currency: "USD",
    description: `1 bid consumed for proposal submission on: "${targetProject.title || projectId}"`,
    from_user_id: user.id,
    metadata: {
      project_id: projectId,
      proposal_id: data.id,
      membership_plan: bidSummary.membershipPlan,
      remaining_bids: bidSummary.availableBids - 1,
    },
  });

  // Increment proposal_count on projects table
  const { data: proj } = await adminClient
    .from("projects")
    .select("proposal_count")
    .eq("id", projectId)
    .maybeSingle();

  if (proj) {
    await adminClient
      .from("projects")
      .update({ proposal_count: (proj.proposal_count || 0) + 1 })
      .eq("id", projectId);
  }

  revalidatePath("/dashboard/freelancer/proposals");
  revalidatePath("/dashboard/freelancer/proposals/new");
  revalidatePath("/dashboard/freelancer/projects");
  revalidatePath(`/dashboard/freelancer/projects/${projectId}`);
  revalidatePath(`/dashboard/client/projects/${projectId}/proposals`);
  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/client/projects");
  revalidatePath("/browse-projects");
  return { error: null, data };
}

export async function withdrawProposal(proposalId: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to withdraw a proposal." };
  }

  // Get freelancer profile
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!flProfile?.id) {
    return { error: "Freelancer profile not found." };
  }

  // Fetch proposal to check ownership and status
  const { data: proposal } = await adminClient
    .from("proposals")
    .select("id, freelancer_id, project_id, status")
    .eq("id", proposalId)
    .maybeSingle();

  if (!proposal) {
    return { error: "Proposal not found." };
  }

  // Enforce ownership
  if (proposal.freelancer_id !== flProfile.id) {
    return { error: "Unauthorized: You do not own this proposal." };
  }

  // Only pending or shortlisted proposals can be withdrawn
  if (proposal.status === "withdrawn") {
    return { error: "This proposal has already been withdrawn." };
  }

  if (proposal.status === "awarded") {
    return { error: "Cannot withdraw a proposal that has already been awarded into a contract." };
  }

  if (!["pending", "submitted", "under_review", "shortlisted"].includes(proposal.status)) {
    return { error: `Cannot withdraw a proposal with status: ${proposal.status}.` };
  }

  // Update proposal status to withdrawn
  const { error: updateErr } = await adminClient
    .from("proposals")
    .update({ status: "withdrawn", updated_at: new Date().toISOString() })
    .eq("id", proposalId);

  if (updateErr) {
    return { error: updateErr.message };
  }

  // Refund 1 bid to freelancer's available allowance
  const refundRef = `BID-REFUND-${proposalId.slice(0, 8)}-${Date.now().toString().slice(-4)}`;
  await adminClient.from("transactions").insert({
    reference_id: refundRef,
    type: "bid_refund",
    status: "completed",
    amount: 1,
    currency: "USD",
    description: "Proposal withdrawn: 1 bid refunded to available allowance.",
    from_user_id: user.id,
    metadata: {
      project_id: proposal.project_id,
      proposal_id: proposalId,
    },
  });

  revalidatePath("/dashboard/freelancer/bids");

  // Decrement project proposal_count if > 0
  if (proposal.project_id) {
    const { data: proj } = await adminClient
      .from("projects")
      .select("proposal_count")
      .eq("id", proposal.project_id)
      .maybeSingle();

    if (proj && proj.proposal_count > 0) {
      await adminClient
        .from("projects")
        .update({ proposal_count: Math.max(0, proj.proposal_count - 1) })
        .eq("id", proposal.project_id);
    }
  }

  revalidatePath("/dashboard/freelancer/proposals");
  revalidatePath("/dashboard/freelancer/proposals/new");
  revalidatePath("/dashboard/freelancer/projects");
  if (proposal.project_id) {
    revalidatePath(`/dashboard/freelancer/projects/${proposal.project_id}`);
  }
  revalidatePath("/dashboard/freelancer");
  if (proposal.project_id) {
    revalidatePath(`/dashboard/client/projects/${proposal.project_id}/proposals`);
  }
  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/client/projects");

  return { error: null };
}

export async function getClientActiveProjects() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required", data: [] };
  }

  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile?.id) {
    return { error: null, data: [] };
  }

  const { data: projects, error } = await adminClient
    .from("projects")
    .select(`
      id,
      title,
      description,
      project_type,
      budget_min,
      budget_max,
      currency,
      status,
      created_at
    `)
    .eq("client_id", clientProfile.id)
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message, data: [] };
  }

  return { error: null, data: projects || [] };
}

export async function inviteFreelancerToExistingProject(formData: {
  projectId: string;
  freelancerId: string;
  message?: string;
}) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to send an invitation." };
  }

  const { data: clientProfile } = await adminClient
    .from("client_profiles")
    .select("id, full_name, company_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!clientProfile?.id) {
    return { error: "Client profile not found. Please complete client onboarding." };
  }

  // Verify that the project belongs to this client
  const { data: project, error: projErr } = await adminClient
    .from("projects")
    .select("id, title, status, client_id")
    .eq("id", formData.projectId)
    .eq("client_id", clientProfile.id)
    .maybeSingle();

  if (projErr || !project) {
    return {
      error: "Project not found or you do not have permission to invite talent to this project.",
    };
  }

  // Resolve target freelancer (support UUID or legacy alias)
  let candidateTarget = formData.freelancerId.trim();
  if (LEGACY_FREELANCER_MAP[candidateTarget]) {
    candidateTarget = LEGACY_FREELANCER_MAP[candidateTarget];
  }

  const { data: targetFreelancer } = await adminClient
    .from("freelancer_profiles")
    .select("id, user_id, full_name")
    .or(`id.eq.${candidateTarget},user_id.eq.${candidateTarget}`)
    .maybeSingle();

  if (!targetFreelancer?.id) {
    return { error: "Selected freelancer was not found in the verified directory." };
  }

  // Check if invitation already exists
  const { data: existingInv } = await adminClient
    .from("invitations")
    .select("id, status")
    .eq("project_id", project.id)
    .eq("freelancer_id", targetFreelancer.id)
    .maybeSingle();

  if (existingInv) {
    return {
      error: `An invitation for "${project.title}" has already been sent to ${targetFreelancer.full_name} (Status: ${existingInv.status}).`,
    };
  }

  // Insert invitation into invitations table
  const { error: invErr } = await adminClient.from("invitations").insert({
    project_id: project.id,
    client_id: clientProfile.id,
    freelancer_id: targetFreelancer.id,
    message:
      formData.message ||
      `Direct invitation from ${clientProfile.company_name || clientProfile.full_name || "a verified client"} for "${project.title}".`,
    status: "pending",
  });

  if (invErr) {
    console.error("Failed to insert invitation:", invErr);
    return { error: invErr.message };
  }

  // Send notification to freelancer
  await adminClient.from("notifications").insert({
    user_id: targetFreelancer.user_id,
    type: "invitation",
    title: `New Project Invitation: ${project.title}`,
    body: `${clientProfile.company_name || clientProfile.full_name || "A client"} has invited you to apply for "${project.title}".`,
    data: {
      project_id: project.id,
      client_id: clientProfile.id,
      project_title: project.title,
    },
    is_read: false,
  });

  // Initialize real conversation & message between client and freelancer
  const [p1, p2] = [user.id, targetFreelancer.user_id].sort();
  let { data: conv } = await adminClient
    .from("conversations")
    .select("id")
    .eq("participant_1", p1)
    .eq("participant_2", p2)
    .eq("project_id", project.id)
    .maybeSingle();

  const invMsgText =
    formData.message ||
    `Direct invitation from ${clientProfile.company_name || clientProfile.full_name || "a verified client"} for "${project.title}".`;

  if (!conv) {
    const { data: newConv } = await adminClient
      .from("conversations")
      .insert({
        participant_1: p1,
        participant_2: p2,
        project_id: project.id,
        last_message_at: new Date().toISOString(),
        last_message_preview: invMsgText,
        unread_count_1: p1 === targetFreelancer.user_id ? 1 : 0,
        unread_count_2: p2 === targetFreelancer.user_id ? 1 : 0,
      })
      .select()
      .single();
    conv = newConv;
  }

  if (conv?.id) {
    await adminClient.from("messages").insert({
      conversation_id: conv.id,
      sender_id: user.id,
      content: invMsgText,
      is_read: false,
    });
  }

  revalidatePath("/dashboard/client");
  revalidatePath("/dashboard/client/projects");
  revalidatePath(`/dashboard/client/projects/${project.id}`);

  return {
    error: null,
    success: true,
    freelancerName: targetFreelancer.full_name,
    projectTitle: project.title,
  };
}
