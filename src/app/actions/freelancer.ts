"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isEligibleMarketplaceProject } from "@/lib/marketplace/projectEligibility";
import { isGenuinePortfolioProject } from "@/lib/freelancer-utils";

export async function getAuthenticatedFreelancer() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Authentication required.");
  }

  const { data: userRecord } = await adminClient
    .from("users")
    .select("id, role, profile_status, is_active, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (
    userRecord &&
    userRecord.role !== "admin" &&
    (!userRecord.onboarding_completed ||
      userRecord.profile_status !== "active" ||
      userRecord.is_active === false)
  ) {
    throw new Error("Pending Review: Your freelancer profile is currently being reviewed by our team.");
  }

  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!flProfile) {
    throw new Error("Freelancer profile not found.");
  }

  return { user, flProfile, adminClient, supabase };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Contracts & Milestones
// ─────────────────────────────────────────────────────────────────────────────

export async function getFreelancerContracts() {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { data: contracts, error } = await adminClient
      .from("contracts")
      .select(`
        id,
        project_id,
        proposal_id,
        client_id,
        freelancer_id,
        title,
        description,
        project_type,
        total_amount,
        currency,
        platform_commission_rate,
        platform_commission_amount,
        freelancer_amount,
        status,
        start_date,
        end_date,
        completed_at,
        created_at,
        projects (
          id,
          title
        ),
        client:client_profiles!contracts_client_id_fkey (
          id,
          user_id,
          company_name,
          full_name,
          avatar_url,
          country,
          rating
        ),
        milestones (
          id,
          title,
          description,
          amount,
          currency,
          due_date,
          status,
          deliverables,
          submission_notes,
          submitted_at,
          approved_at,
          revision_count
        )
      `)
      .eq("freelancer_id", flProfile.id)
      .order("created_at", { ascending: false });

    if (error) {
      // Fallback if foreign key name differs
      const { data: fallbackContracts, error: fbErr } = await adminClient
        .from("contracts")
        .select(`
          id,
          project_id,
          proposal_id,
          client_id,
          freelancer_id,
          title,
          description,
          project_type,
          total_amount,
          currency,
          platform_commission_rate,
          platform_commission_amount,
          freelancer_amount,
          status,
          start_date,
          end_date,
          completed_at,
          created_at,
          projects (
            id,
            title
          ),
          client_profiles (
            id,
            user_id,
            company_name,
            full_name,
            avatar_url,
            country,
            rating
          ),
          milestones (
            id,
            title,
            description,
            amount,
            currency,
            due_date,
            status,
            deliverables,
            submission_notes,
            submitted_at,
            approved_at,
            revision_count
          )
        `)
        .eq("freelancer_id", flProfile.id)
        .order("created_at", { ascending: false });

      if (fbErr) {
        console.error("Error fetching freelancer contracts:", fbErr);
        return { error: fbErr.message, data: [] };
      }

      return {
        error: null,
        data: (fallbackContracts || []).map((c: any) => ({
          ...c,
          client: c.client_profiles,
          project: c.projects,
          milestones: c.milestones || [],
        })),
      };
    }

    return {
      error: null,
      data: (contracts || []).map((c: any) => ({
        ...c,
        client: c.client || c.client_profiles,
        project: c.projects,
        milestones: c.milestones || [],
      })),
    };
  } catch (err: any) {
    return { error: err.message, data: [] };
  }
}

export async function getFreelancerContractDetail(contractId: string) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { data: contract, error } = await adminClient
      .from("contracts")
      .select(`
        id,
        project_id,
        proposal_id,
        client_id,
        freelancer_id,
        title,
        description,
        project_type,
        total_amount,
        currency,
        platform_commission_rate,
        platform_commission_amount,
        freelancer_amount,
        status,
        start_date,
        end_date,
        completed_at,
        created_at,
        projects (
          id,
          title,
          description,
          budget_min,
          budget_max,
          currency
        ),
        client_profiles (
          id,
          user_id,
          company_name,
          full_name,
          avatar_url,
          country,
          rating,
          is_verified
        ),
        milestones (
          id,
          title,
          description,
          amount,
          currency,
          due_date,
          status,
          deliverables,
          submission_notes,
          submitted_at,
          approved_at,
          revision_count
        )
      `)
      .eq("id", contractId)
      .eq("freelancer_id", flProfile.id)
      .maybeSingle();

    if (error || !contract) {
      return { error: error?.message || "Contract not found or access denied.", data: null };
    }

    return {
      error: null,
      data: {
        ...contract,
        client: contract.client_profiles,
        project: contract.projects,
        milestones: (contract.milestones || []).sort(
          (a: any, b: any) => new Date(a.due_date || a.created_at).getTime() - new Date(b.due_date || b.created_at).getTime()
        ),
      },
    };
  } catch (err: any) {
    return { error: err.message, data: null };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Deliverable Submission & Revision Cycle
// ─────────────────────────────────────────────────────────────────────────────

export async function submitMilestoneDeliverable(
  milestoneId: string,
  deliverables: string,
  submissionNotes: string
) {
  try {
    const { flProfile, user, adminClient } = await getAuthenticatedFreelancer();

    if (!deliverables || deliverables.trim().length === 0) {
      return { error: "Please provide deliverable links, repository URL, or submission details." };
    }

    // Fetch milestone & verify ownership
    const { data: milestone, error: mErr } = await adminClient
      .from("milestones")
      .select("*, contracts(id, client_id, freelancer_id, title)")
      .eq("id", milestoneId)
      .maybeSingle();

    if (mErr || !milestone) {
      return { error: "Milestone not found." };
    }

    if (milestone.contracts.freelancer_id !== flProfile.id) {
      return { error: "Unauthorized: Contract freelancer mismatch." };
    }

    if (["approved", "disputed", "cancelled"].includes(milestone.status)) {
      return { error: `Cannot submit work for milestone with status "${milestone.status}".` };
    }

    // Update milestone to submitted
    const { error: updateErr } = await adminClient
      .from("milestones")
      .update({
        status: "submitted",
        deliverables: deliverables.trim(),
        submission_notes: submissionNotes?.trim() || "",
        submitted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", milestoneId);

    if (updateErr) {
      return { error: updateErr.message };
    }

    // Notify client
    const { data: clientUser } = await adminClient
      .from("client_profiles")
      .select("user_id")
      .eq("id", milestone.contracts.client_id)
      .maybeSingle();

    if (clientUser?.user_id) {
      await adminClient.from("notifications").insert({
        user_id: clientUser.user_id,
        type: "work_submitted",
        title: "Work Submitted for Review",
        message: `${flProfile.full_name} submitted deliverables for milestone "${milestone.title}".`,
        actionUrl: `/dashboard/client/contracts/${milestone.contracts.id}`,
        is_read: false,
      });
    }

    revalidatePath(`/dashboard/freelancer/contracts/${milestone.contracts.id}`);
    revalidatePath("/dashboard/freelancer/contracts");
    revalidatePath(`/dashboard/client/contracts/${milestone.contracts.id}`);
    revalidatePath("/dashboard/client/milestones");

    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Contract Disputes
// ─────────────────────────────────────────────────────────────────────────────

export async function raiseContractDispute(
  contractId: string,
  reason: string,
  description: string,
  milestoneId?: string
) {
  try {
    const { flProfile, user, adminClient } = await getAuthenticatedFreelancer();

    if (!reason || reason.trim().length === 0) {
      return { error: "Please select or provide a dispute reason." };
    }

    if (!description || description.trim().length < 20) {
      return { error: "Please provide a detailed dispute description (minimum 20 characters)." };
    }

    // Fetch contract
    const { data: contract, error: cErr } = await adminClient
      .from("contracts")
      .select("*, client_profiles(id, user_id)")
      .eq("id", contractId)
      .eq("freelancer_id", flProfile.id)
      .maybeSingle();

    if (cErr || !contract) {
      return { error: "Contract not found or access denied." };
    }

    const clientUserId = contract.client_profiles?.user_id;
    if (!clientUserId) {
      return { error: "Client account could not be resolved for dispute notification." };
    }

    // Create dispute row
    const { data: dispute, error: dErr } = await adminClient
      .from("disputes")
      .insert({
        contract_id: contractId,
        milestone_id: milestoneId || null,
        raised_by: user.id,
        against_user: clientUserId,
        reason: reason.trim(),
        description: description.trim(),
        status: "open",
      })
      .select()
      .single();

    if (dErr) {
      return { error: dErr.message };
    }

    // Update contract status to disputed
    await adminClient
      .from("contracts")
      .update({ status: "disputed", updated_at: new Date().toISOString() })
      .eq("id", contractId);

    // If milestone was specified, update it too
    if (milestoneId) {
      await adminClient
        .from("milestones")
        .update({ status: "disputed", updated_at: new Date().toISOString() })
        .eq("id", milestoneId);
    }

    // Notify client
    await adminClient.from("notifications").insert({
      user_id: clientUserId,
      type: "dispute_raised",
      title: "Contract Dispute Raised",
      message: `${flProfile.full_name} has raised a dispute on contract "${contract.title}". WEYVORA Mediation is reviewing the matter.`,
      actionUrl: `/dashboard/client/contracts/${contractId}`,
      is_read: false,
    });

    revalidatePath(`/dashboard/freelancer/contracts/${contractId}`);
    revalidatePath("/dashboard/freelancer/contracts");
    revalidatePath(`/dashboard/client/contracts/${contractId}`);

    return { error: null, disputeId: dispute.id };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Saved Projects
// ─────────────────────────────────────────────────────────────────────────────

export async function toggleSaveProject(projectId: string) {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Authentication required to bookmark projects.", isSaved: false };
    }

    // Check if already saved
    const { data: existing } = await adminClient
      .from("saved_projects")
      .select("id")
      .eq("user_id", user.id)
      .eq("project_id", projectId)
      .maybeSingle();

    if (existing) {
      await adminClient.from("saved_projects").delete().eq("id", existing.id);
      revalidatePath("/dashboard/freelancer/saved-projects");
      revalidatePath("/dashboard/freelancer/projects");
      return { error: null, isSaved: false };
    } else {
      await adminClient.from("saved_projects").insert({
        user_id: user.id,
        project_id: projectId,
      });
      revalidatePath("/dashboard/freelancer/saved-projects");
      revalidatePath("/dashboard/freelancer/projects");
      return { error: null, isSaved: true };
    }
  } catch (err: any) {
    return { error: err.message, isSaved: false };
  }
}

export async function getSavedProjects() {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Authentication required", data: [] };
    }

    const { data: savedRows, error } = await adminClient
      .from("saved_projects")
      .select(`
        id,
        project_id,
        created_at,
        project:projects (
          id,
          title,
          description,
          budget_min,
          budget_max,
          currency,
          project_type,
          experience_level,
          status,
          proposal_count,
          created_at,
          client:client_profiles!projects_client_id_fkey (
            company_name,
            full_name,
            country,
            is_verified,
            total_spent
          ),
          project_skills (
            skills (
              name
            )
          )
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      // Fallback if foreign key differs
      const { data: fbRows } = await adminClient
        .from("saved_projects")
        .select(`
          id,
          project_id,
          created_at,
          projects (
            id,
            title,
            description,
            budget_min,
            budget_max,
            currency,
            project_type,
            experience_level,
            status,
            proposal_count,
            created_at,
            client_profiles (
              company_name,
              full_name,
              country,
              is_verified,
              total_spent
            )
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      return {
        error: null,
        data: (fbRows || [])
          .filter((r: any) => r.projects && isEligibleMarketplaceProject(r.projects, { allowSamples: false }))
          .map((r: any) => ({
            bookmarkId: r.id,
            savedAt: r.created_at,
            ...r.projects,
            id: r.projects?.id || r.project_id,
            projectId: r.projects?.id || r.project_id,
            client: r.projects?.client_profiles,
          })),
      };
    }

    return {
      error: null,
      data: (savedRows || [])
        .filter((r: any) => r.project && isEligibleMarketplaceProject(r.project, { allowSamples: false }))
        .map((r: any) => ({
          bookmarkId: r.id,
          savedAt: r.created_at,
          ...r.project,
          id: r.project?.id || r.project_id,
          projectId: r.project?.id || r.project_id,
          client: r.project?.client,
        })),
    };
  } catch (err: any) {
    return { error: err.message, data: [] };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Notifications
// ─────────────────────────────────────────────────────────────────────────────

export async function getFreelancerNotifications() {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { error: "Authentication required", data: [] };

    const { data: notifs, error } = await adminClient
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) return { error: error.message, data: [] };

    return { error: null, data: notifs || [] };
  } catch (err: any) {
    return { error: err.message, data: [] };
  }
}

export async function markNotificationAsRead(notificationId: string) {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { error: "Authentication required" };

    const { error } = await adminClient
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("id", notificationId)
      .eq("user_id", user.id);

    if (error) return { error: error.message };

    revalidatePath("/dashboard/freelancer/notifications");
    return { error: null };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function markAllNotificationsAsRead() {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { error: "Authentication required" };

    const { error } = await adminClient
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (error) return { error: error.message };

    revalidatePath("/dashboard/freelancer/notifications");
    return { error: null };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Settings & Security
// ─────────────────────────────────────────────────────────────────────────────

export async function updateFreelancerSettings(data: {
  fullName?: string;
  country?: string;
  timezone?: string;
  preferredCurrency?: string;
  hourlyRate?: number;
}) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (data.fullName !== undefined) updatePayload.full_name = data.fullName.trim();
    if (data.country !== undefined) updatePayload.country = data.country.trim();
    if (data.timezone !== undefined) updatePayload.timezone = data.timezone.trim();
    if (data.preferredCurrency !== undefined) updatePayload.preferred_currency = data.preferredCurrency.trim();
    if (data.hourlyRate !== undefined) updatePayload.hourly_rate = Number(data.hourlyRate);

    const { error } = await adminClient
      .from("freelancer_profiles")
      .update(updatePayload)
      .eq("id", flProfile.id);

    if (error) return { error: error.message };

    revalidatePath("/dashboard/freelancer/settings");
    revalidatePath("/dashboard/freelancer/profile");
    revalidatePath("/dashboard/freelancer");

    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function updateFreelancerPassword(newPassword: string) {
  try {
    const { supabase } = await getAuthenticatedFreelancer();

    if (!newPassword || newPassword.length < 8) {
      return { error: "Password must be at least 8 characters long." };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) return { error: error.message };

    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function deactivateFreelancerAccount() {
  try {
    const { user, adminClient, supabase } = await getAuthenticatedFreelancer();

    await adminClient
      .from("users")
      .update({
        profile_status: "suspended",
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    await supabase.auth.signOut();
    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// 8. Detailed Profile & Reputation
// ─────────────────────────────────────────────────────────────────────────────

export async function getFreelancerProfileDetailed() {
  try {
    const { user, flProfile, adminClient } = await getAuthenticatedFreelancer();

    // 1. Fetch work experiences
    const { data: experiences = [] } = await adminClient
      .from("work_experience")
      .select("*")
      .eq("freelancer_id", flProfile.id)
      .order("start_date", { ascending: false });

    // 2. Fetch education
    const { data: education = [] } = await adminClient
      .from("education")
      .select("*")
      .eq("freelancer_id", flProfile.id)
      .order("start_year", { ascending: false });

    // 3. Fetch portfolio (strictly genuine portfolio items)
    const { data: rawPortfolios = [] } = await adminClient
      .from("portfolios")
      .select("*")
      .eq("freelancer_id", flProfile.id)
      .order("created_at", { ascending: false });

    const portfolios = (rawPortfolios || []).filter(isGenuinePortfolioProject);

    // 4. Fetch skills
    const { data: skills = [] } = await adminClient
      .from("freelancer_skills")
      .select("*, skills(*)")
      .eq("freelancer_id", flProfile.id);

    // 5. Fetch certificates
    const { data: certificates = [] } = await adminClient
      .from("certificates")
      .select("*")
      .eq("user_id", user.id)
      .order("issued_at", { ascending: false });

      // 6. Fetch reviews (excluding seeded/demo reviews)
    const { data: rawReviews = [] } = await adminClient
      .from("reviews")
      .select("*, contracts(title)")
      .eq("reviewee_id", user.id)
      .order("created_at", { ascending: false });

    const { isExcludedDemoReview } = await import("@/lib/marketplace/demoExclusions");
    const reviews = (rawReviews || []).filter(
      (r: any) =>
        !isExcludedDemoReview({
          reviewId: r.id,
          reviewerId: r.reviewer_id,
          revieweeId: r.reviewee_id,
        })
    );

    // 7. Fetch achievements
    const { data: achievements = [] } = await adminClient
      .from("user_achievements")
      .select("*, achievement_types(*)")
      .eq("user_id", user.id);

    return {
      error: null,
      profile: flProfile,
      experiences: experiences || [],
      education: education || [],
      portfolios: portfolios || [],
      skills: skills || [],
      certificates: certificates || [],
      reviews: reviews || [],
      achievements: achievements || [],
    };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. Invitations & Direct Offers
// ─────────────────────────────────────────────────────────────────────────────

export async function getFreelancerInvitations() {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { data: invitations, error } = await adminClient
      .from("invitations")
      .select(`
        id,
        project_id,
        client_id,
        freelancer_id,
        message,
        status,
        responded_at,
        created_at,
        projects (
          id,
          title,
          description,
          budget_min,
          budget_max,
          currency,
          project_type,
          status
        ),
        client:client_profiles!invitations_client_id_fkey (
          id,
          company_name,
          full_name,
          avatar_url,
          country,
          rating
        )
      `)
      .eq("freelancer_id", flProfile.id)
      .order("created_at", { ascending: false });

    if (error) {
      // Fallback query without explicit foreign key syntax if needed
      const { data: fallback, error: fbErr } = await adminClient
        .from("invitations")
        .select(`
          id,
          project_id,
          client_id,
          freelancer_id,
          message,
          status,
          responded_at,
          created_at,
          projects(id, title, description, budget_min, budget_max, currency, project_type, status),
          client_profiles(id, company_name, full_name, avatar_url, country, rating)
        `)
        .eq("freelancer_id", flProfile.id)
        .order("created_at", { ascending: false });

      if (fbErr) return { error: fbErr.message, invitations: [] };
      return { error: null, invitations: fallback || [] };
    }

    return { error: null, invitations: invitations || [] };
  } catch (err: any) {
    return { error: err.message, invitations: [] };
  }
}

export async function respondToInvitation(
  invitationId: string,
  action: "accepted" | "declined",
  responseMessage?: string
) {
  try {
    const { flProfile, user, adminClient } = await getAuthenticatedFreelancer();

    const { data: inv, error: invErr } = await adminClient
      .from("invitations")
      .select("*, projects(id, title), client_profiles(id, user_id)")
      .eq("id", invitationId)
      .eq("freelancer_id", flProfile.id)
      .single();

    if (invErr || !inv) {
      return { error: "Invitation not found or access denied." };
    }

    if (inv.status !== "pending") {
      return { error: `Invitation has already been ${inv.status}.` };
    }

    // Update invitation
    const { error: updErr } = await adminClient
      .from("invitations")
      .update({
        status: action,
        responded_at: new Date().toISOString(),
      })
      .eq("id", invitationId);

    if (updErr) return { error: updErr.message };

    const clientUserId = inv.client_profiles?.user_id;

    // Notify client
    if (clientUserId) {
      await adminClient.from("notifications").insert({
        user_id: clientUserId,
        type: action === "accepted" ? "invitation_accepted" : "invitation_declined",
        title: action === "accepted" ? "Invitation Accepted!" : "Invitation Declined",
        message: `${flProfile.full_name} has ${action} your invitation to interview for "${inv.projects?.title}".`,
        actionUrl: `/dashboard/client/invitations`,
        is_read: false,
      });

      // If accepted, initiate or find conversation
      if (action === "accepted") {
        const { data: conv } = await adminClient
          .from("conversations")
          .select("id")
          .or(`and(participant_1.eq.${user.id},participant_2.eq.${clientUserId}),and(participant_1.eq.${clientUserId},participant_2.eq.${user.id})`)
          .maybeSingle();

        let convId = conv?.id;
        if (!convId) {
          const { data: newConv } = await adminClient
            .from("conversations")
            .insert({
              project_id: inv.project_id,
              participant_1: user.id,
              participant_2: clientUserId,
              last_message_at: new Date().toISOString(),
              last_message_preview: `Invitation accepted for "${inv.projects?.title}"`,
              unread_count_1: 0,
              unread_count_2: 1,
            })
            .select()
            .single();
          convId = newConv?.id;
        }

        if (convId) {
          await adminClient.from("messages").insert({
            conversation_id: convId,
            sender_id: user.id,
            message_type: "text",
            content: responseMessage?.trim() || `Hello! I have accepted your invitation to interview for "${inv.projects?.title}". Looking forward to speaking!`,
            is_read: false,
          });
        }
      }
    }

    revalidatePath("/dashboard/freelancer/invitations");
    revalidatePath("/dashboard/freelancer/proposals");
    revalidatePath("/dashboard/freelancer");

    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. Services Marketplace (Packages & Offerings)
// ─────────────────────────────────────────────────────────────────────────────

export interface ServicePackage {
  name: string;
  price: number;
  deliveryDays: number;
  revisions: number;
  description: string;
  features: string[];
}

export interface FreelancerServiceInput {
  title: string;
  category: string;
  description: string;
  coverImage?: string;
  basicPackage: ServicePackage;
  standardPackage: ServicePackage;
  premiumPackage: ServicePackage;
}

export async function getFreelancerServices() {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    // Query portfolios with service tag
    const { data: rows = [], error } = await adminClient
      .from("portfolios")
      .select("*")
      .eq("freelancer_id", flProfile.id)
      .order("created_at", { ascending: false });

    if (error) return { error: error.message, services: [] };

    // Filter services encoded in portfolios
    const services = (rows || [])
      .filter((r: any) => r.skills && r.skills.includes("service:packaged_offering"))
      .map((r: any) => {
        let meta: any = {};
        try {
          meta = JSON.parse(r.description || "{}");
        } catch {
          meta = { description: r.description };
        }
        return {
          id: r.id,
          title: r.title,
          coverImage: r.cover_image_url,
          category: meta.category || "General",
          description: meta.description || "",
          basicPackage: meta.basicPackage,
          standardPackage: meta.standardPackage,
          premiumPackage: meta.premiumPackage,
          isActive: r.is_featured,
          createdAt: r.created_at,
        };
      });

    return { error: null, services };
  } catch (err: any) {
    return { error: err.message, services: [] };
  }
}

export async function getPublicServiceById(serviceId: string) {
  try {
    const adminClient = (await createAdminClient()) as any;

    const { data: row, error } = await adminClient
      .from("portfolios")
      .select(`
        id,
        title,
        cover_image_url,
        description,
        skills,
        is_featured,
        created_at,
        freelancer_id,
        freelancer:freelancer_profiles(
          id,
          full_name,
          avatar_url,
          title,
          rating,
          completed_projects,
          country,
          hourly_rate,
          user_id
        )
      `)
      .eq("id", serviceId)
      .maybeSingle();

    if (error || !row) {
      return { error: "Service not found or inactive.", service: null };
    }

    const { isExcludedDemoFreelancer } = await import("@/lib/marketplace/demoExclusions");
    if (
      isExcludedDemoFreelancer({
        profileId: row.freelancer?.id || row.freelancer_id,
        userId: row.freelancer?.user_id,
      })
    ) {
      return { error: "Service not found or inactive.", service: null };
    }

    let meta: any = {};
    try {
      meta = JSON.parse(row.description || "{}");
    } catch {
      meta = { description: row.description };
    }

    const service = {
      id: row.id,
      title: row.title,
      coverImage: row.cover_image_url,
      category: meta.category || "General",
      description: meta.description || "",
      basicPackage: meta.basicPackage || null,
      standardPackage: meta.standardPackage || null,
      premiumPackage: meta.premiumPackage || null,
      isActive: row.is_featured,
      createdAt: row.created_at,
      freelancer: row.freelancer || null,
    };

    return { error: null, service };
  } catch (err: any) {
    return { error: err.message, service: null };
  }
}

export async function saveFreelancerService(service: FreelancerServiceInput & { id?: string }) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    if (!service.title || service.title.trim().length < 5) {
      return { error: "Service title must be at least 5 characters long." };
    }

    if (!service.basicPackage?.price || service.basicPackage.price <= 0) {
      return { error: "Basic package must have a valid price." };
    }

    const payload = {
      category: service.category || "Development",
      description: service.description || "",
      basicPackage: service.basicPackage,
      standardPackage: service.standardPackage,
      premiumPackage: service.premiumPackage,
    };

    if (service.id) {
      // Update existing service
      const { error } = await adminClient
        .from("portfolios")
        .update({
          title: service.title.trim(),
          cover_image_url: service.coverImage || null,
          description: JSON.stringify(payload),
          updated_at: new Date().toISOString(),
        })
        .eq("id", service.id)
        .eq("freelancer_id", flProfile.id);

      if (error) return { error: error.message };
    } else {
      // Create new service
      const { error } = await adminClient.from("portfolios").insert({
        freelancer_id: flProfile.id,
        title: service.title.trim(),
        cover_image_url: service.coverImage || null,
        description: JSON.stringify(payload),
        project_url: `/services/${encodeURIComponent(service.title.toLowerCase().replace(/\\s+/g, "-"))}`,
        skills: ["service:packaged_offering", service.category || "service"],
        is_featured: true,
      });

      if (error) return { error: error.message };
    }

    revalidatePath("/dashboard/freelancer/services");
    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function deleteFreelancerService(serviceId: string) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { error } = await adminClient
      .from("portfolios")
      .delete()
      .eq("id", serviceId)
      .eq("freelancer_id", flProfile.id);

    if (error) return { error: error.message };

    revalidatePath("/dashboard/freelancer/services");
    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. Invoices & Financial Reports
// ─────────────────────────────────────────────────────────────────────────────

export interface FreelancerInvoice {
  id: string;
  invoiceNumber: string;
  transactionRef: string;
  date: string;
  contractTitle: string;
  milestoneTitle: string;
  clientCompany: string;
  clientName: string;
  grossAmount: number;
  platformFee: number;
  netPayout: number;
  currency: string;
  status: string;
}

export async function getFreelancerInvoices() {
  try {
    const { user, flProfile, adminClient } = await getAuthenticatedFreelancer();

    // Query earning transactions
    const { data: txs = [], error } = await adminClient
      .from("transactions")
      .select(`
        id,
        reference_id,
        amount,
        currency,
        status,
        description,
        created_at,
        metadata,
        contract:contracts (
          id,
          title,
          client:client_profiles!contracts_client_id_fkey (
            company_name,
            full_name,
            country
          )
        ),
        milestone:milestones (
          id,
          title,
          amount
        )
      `)
      .eq("to_user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      // Fallback
      const { data: fallback = [] } = await adminClient
        .from("transactions")
        .select("*")
        .eq("to_user_id", user.id)
        .order("created_at", { ascending: false });

      const invoices: FreelancerInvoice[] = (fallback || []).map((t: any) => ({
        id: t.id,
        invoiceNumber: `INV-${t.reference_id?.slice(-6) || t.id.slice(0, 6)}`,
        transactionRef: t.reference_id || `TX-${t.id.slice(0, 8)}`,
        date: t.created_at,
        contractTitle: "Client Work Settlement",
        milestoneTitle: t.description || "Completed Milestone",
        clientCompany: "WEYVORA Enterprise Client",
        clientName: "Client Organization",
        grossAmount: Number(t.amount) / 0.95,
        platformFee: (Number(t.amount) / 0.95) * 0.05,
        netPayout: Number(t.amount),
        currency: t.currency || "USD",
        status: t.status,
      }));

      return { error: null, invoices };
    }

    const invoices: FreelancerInvoice[] = (txs || []).map((t: any) => {
      const net = Number(t.amount);
      const gross = t.metadata?.gross_amount ? Number(t.metadata.gross_amount) : net / 0.95;
      const fee = gross - net;
      return {
        id: t.id,
        invoiceNumber: t.metadata?.invoice_number || `INV-${t.reference_id?.slice(-6) || t.id.slice(0, 6)}`,
        transactionRef: t.reference_id || `TX-${t.id.slice(0, 8)}`,
        date: t.created_at,
        contractTitle: t.contract?.title || "Contract Milestone Settlement",
        milestoneTitle: t.milestone?.title || t.description || "Milestone Deliverable",
        clientCompany: t.contract?.client?.company_name || "Enterprise Client",
        clientName: t.contract?.client?.full_name || "Client Representative",
        grossAmount: gross,
        platformFee: fee,
        netPayout: net,
        currency: t.currency || "USD",
        status: t.status,
      };
    });

    return { error: null, invoices };
  } catch (err: any) {
    return { error: err.message, invoices: [] };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. Calendar & Milestones Schedule
// ─────────────────────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string;
  title: string;
  type: "milestone_deadline" | "submission" | "approved";
  contractId: string;
  contractTitle: string;
  dueDate: string;
  amount: number;
  currency: string;
  status: string;
}

export async function getFreelancerCalendarEvents() {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { data: contracts = [] } = await adminClient
      .from("contracts")
      .select(`
        id,
        title,
        status,
        milestones (
          id,
          title,
          amount,
          currency,
          due_date,
          status,
          submitted_at,
          approved_at
        )
      `)
      .eq("freelancer_id", flProfile.id)
      .in("status", ["active", "completed"]);

    const events: CalendarEvent[] = [];

    for (const c of contracts || []) {
      for (const m of c.milestones || []) {
        if (m.due_date) {
          events.push({
            id: m.id,
            title: `${m.title} (${c.title})`,
            type: m.status === "approved" ? "approved" : m.status === "submitted" ? "submission" : "milestone_deadline",
            contractId: c.id,
            contractTitle: c.title,
            dueDate: m.due_date,
            amount: Number(m.amount),
            currency: m.currency || "USD",
            status: m.status,
          });
        }
      }
    }

    // Sort by due date ascending
    events.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    return { error: null, events };
  } catch (err: any) {
    return { error: err.message, events: [] };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. Reputation, Reviews & Achievements
// ─────────────────────────────────────────────────────────────────────────────

export async function getFreelancerReputationData() {
  try {
    const { user, flProfile, adminClient } = await getAuthenticatedFreelancer();

    // 1. Fetch reviews (excluding seeded/demo reviews)
    const { data: rawReviews = [] } = await adminClient
      .from("reviews")
      .select(`
        id,
        rating,
        title,
        comment,
        reviewer_id,
        reviewee_id,
        created_at,
        reviewer:users!reviews_reviewer_id_fkey (
          id,
          email
        ),
        contract:contracts!reviews_contract_id_fkey (
          id,
          title,
          client:client_profiles!contracts_client_id_fkey (
            company_name,
            full_name
          )
        )
      `)
      .eq("reviewee_id", user.id)
      .order("created_at", { ascending: false });

    const { isExcludedDemoReview } = await import("@/lib/marketplace/demoExclusions");
    const reviews = (rawReviews || []).filter(
      (r: any) =>
        !isExcludedDemoReview({
          reviewId: r.id,
          reviewerId: r.reviewer_id || r.reviewer?.id,
          revieweeId: r.reviewee_id || user.id,
        })
    );

    // 2. Fetch all achievement types
    const { data: allTypes = [] } = await adminClient
      .from("achievement_types")
      .select("*")
      .order("created_at", { ascending: true });

    // 3. Fetch user's earned achievements
    const { data: userAchievements = [] } = await adminClient
      .from("user_achievements")
      .select("*, achievement_types(*)")
      .eq("user_id", user.id);

    const earnedTypeIds = new Set(userAchievements.map((ua: any) => ua.achievement_type_id));

    // Combine achievements with earned status
    const achievements = allTypes.map((t: any) => ({
      ...t,
      isEarned: earnedTypeIds.has(t.id),
      earnedAt: userAchievements.find((ua: any) => ua.achievement_type_id === t.id)?.earned_at || null,
    }));

    // Calculate metrics
    const rating = Number(flProfile.rating || 5.0);
    const reviewCount = reviews.length;
    const completedProjects = Number(flProfile.total_projects_completed || 0);

    return {
      error: null,
      reviews: reviews || [],
      achievements,
      stats: {
        rating,
        reviewCount,
        completedProjects,
        onTimeDeliveryRate: completedProjects > 0 ? 98 : 100,
        repeatClientRate: completedProjects > 2 ? 40 : 0,
      },
    };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. Safety, Support Tickets & Reports
// ─────────────────────────────────────────────────────────────────────────────

export async function getFreelancerSupportTickets() {
  try {
    const { user, adminClient } = await getAuthenticatedFreelancer();

    const { data: tickets = [], error } = await adminClient
      .from("support_tickets")
      .select(`
        id,
        ticket_number,
        subject,
        description,
        category,
        priority,
        status,
        created_at,
        updated_at,
        ticket_messages (
          id,
          sender_id,
          message,
          created_at
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) return { error: error.message, tickets: [] };
    return { error: null, tickets: tickets || [] };
  } catch (err: any) {
    return { error: err.message, tickets: [] };
  }
}

export async function createFreelancerSupportTicket(
  subject: string,
  category: string,
  priority: string,
  description: string
) {
  try {
    const { user, adminClient } = await getAuthenticatedFreelancer();

    if (!subject || subject.trim().length < 5) {
      return { error: "Please enter a descriptive subject (at least 5 characters)." };
    }
    if (!description || description.trim().length < 20) {
      return { error: "Please provide a detailed description (at least 20 characters)." };
    }

    const ticketNumber = `TICK-${Math.floor(100000 + Math.random() * 900000)}`;

    const { data: ticket, error: tErr } = await adminClient
      .from("support_tickets")
      .insert({
        ticket_number: ticketNumber,
        user_id: user.id,
        subject: subject.trim(),
        description: description.trim(),
        category: category || "general",
        priority: priority || "normal",
        status: "open",
      })
      .select()
      .single();

    if (tErr) return { error: tErr.message };

    // Record initial message
    await adminClient.from("ticket_messages").insert({
      ticket_id: ticket.id,
      sender_id: user.id,
      message: description.trim(),
      is_internal: false,
    });

    revalidatePath("/dashboard/freelancer/support");
    return { error: null, ticket };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function addTicketReply(ticketId: string, message: string) {
  try {
    const { user, adminClient } = await getAuthenticatedFreelancer();

    if (!message || message.trim().length === 0) {
      return { error: "Reply message cannot be empty." };
    }

    const { error } = await adminClient.from("ticket_messages").insert({
      ticket_id: ticketId,
      sender_id: user.id,
      message: message.trim(),
      is_internal: false,
    });

    if (error) return { error: error.message };

    // Update ticket updated_at
    await adminClient
      .from("support_tickets")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", ticketId);

    revalidatePath("/dashboard/freelancer/support");
    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function submitUserReport(
  reportedType: "user" | "project" | "message",
  reportedId: string,
  reason: string,
  description: string
) {
  try {
    const { user, adminClient } = await getAuthenticatedFreelancer();

    if (!reason || reason.trim().length === 0) {
      return { error: "Please select a reason for the report." };
    }

    const { data, error } = await adminClient.from("reports").insert({
      reporter_id: user.id,
      reported_type: reportedType,
      reported_id: reportedId,
      reason: reason.trim(),
      description: description?.trim() || "",
      status: "pending",
    }).select().single();

    if (error) return { error: error.message };

    return { error: null, success: true, reportId: data?.id };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. Identity Verification Architecture
// ─────────────────────────────────────────────────────────────────────────────

export async function submitIdentityVerification(
  documentType: string,
  documentNumber: string
) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    if (!documentType || !documentNumber || documentNumber.trim().length < 4) {
      return { error: "Please provide valid government identity document details." };
    }

    // Set status to pending verification
    const { error } = await adminClient
      .from("freelancer_profiles")
      .update({
        identity_verification_status: "pending",
        updated_at: new Date().toISOString(),
      })
      .eq("id", flProfile.id);

    if (error) return { error: error.message };

    revalidatePath("/dashboard/freelancer/settings");
    revalidatePath("/dashboard/freelancer/profile");
    revalidatePath("/dashboard/freelancer");

    return {
      error: null,
      success: true,
      status: "pending",
      message: "Identity verification submitted. Verification provider review PENDING CONFIGURATION.",
    };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 16. Notification Preferences
// ─────────────────────────────────────────────────────────────────────────────

export async function getFreelancerNotificationPreferences() {
  try {
    const { user, adminClient } = await getAuthenticatedFreelancer();

    const { data: prefs } = await adminClient
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!prefs) {
      // Return defaults
      return {
        email_new_proposal: true,
        email_proposal_accepted: true,
        email_new_message: true,
        email_milestone_update: true,
        email_assessment_complete: true,
        email_certificate_issued: true,
        push_new_proposal: true,
        push_new_message: true,
        push_milestone_update: true,
      };
    }

    return prefs;
  } catch (err: any) {
    return null;
  }
}

export async function updateFreelancerNotificationPreferences(preferences: Record<string, boolean>) {
  try {
    const { user, adminClient } = await getAuthenticatedFreelancer();

    const { data: existing } = await adminClient
      .from("notification_preferences")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.id) {
      await adminClient
        .from("notification_preferences")
        .update({
          ...preferences,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
    } else {
      await adminClient
        .from("notification_preferences")
        .insert({
          user_id: user.id,
          ...preferences,
        });
    }

    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// 17. Time Tracking & Work Diary
// ─────────────────────────────────────────────────────────────────────────────

export interface TimeLogInput {
  contractId: string;
  milestoneId?: string | null;
  durationMinutes: number;
  description: string;
  startTime?: string;
  endTime?: string;
  isManual?: boolean;
}

export async function logWorkSession(input: TimeLogInput) {
  try {
    const { user, flProfile, adminClient } = await getAuthenticatedFreelancer();

    if (!input.contractId) {
      return { error: "Contract ID is required." };
    }
    if (!input.durationMinutes || input.durationMinutes <= 0) {
      return { error: "Tracked time must be greater than zero minutes." };
    }
    if (!input.description || input.description.trim().length === 0) {
      return { error: "Work diary description is required." };
    }

    // Verify contract belongs to freelancer
    const { data: contract, error: cErr } = await adminClient
      .from("contracts")
      .select("id, client_id, title, currency, client:client_profiles!contracts_client_id_fkey(user_id)")
      .eq("id", input.contractId)
      .eq("freelancer_id", flProfile.id)
      .maybeSingle();

    if (cErr || !contract) {
      return { error: "Contract not found or access denied." };
    }

    const clientUserId = contract.client?.user_id || null;
    const hours = Number((input.durationMinutes / 60).toFixed(2));
    const refId = `TIME-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(7).toUpperCase()}`;

    // Record in transactions table with type 'time_log'
    const { data: logEntry, error: logErr } = await adminClient
      .from("transactions")
      .insert({
        reference_id: refId,
        type: "time_log",
        status: "logged",
        amount: hours,
        currency: contract.currency || "USD",
        description: input.description.trim(),
        from_user_id: user.id,
        to_user_id: clientUserId,
        contract_id: input.contractId,
        milestone_id: input.milestoneId || null,
        metadata: {
          duration_minutes: input.durationMinutes,
          start_time: input.startTime || new Date(Date.now() - input.durationMinutes * 60000).toISOString(),
          end_time: input.endTime || new Date().toISOString(),
          is_manual: input.isManual ?? true,
          contract_title: contract.title,
        },
      })
      .select()
      .single();

    if (logErr) return { error: logErr.message };

    revalidatePath(`/dashboard/freelancer/contracts/${input.contractId}`);
    return { error: null, success: true, log: logEntry };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function getContractTimeLogs(contractId: string) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    // Verify contract access
    const { data: contract } = await adminClient
      .from("contracts")
      .select("id")
      .eq("id", contractId)
      .eq("freelancer_id", flProfile.id)
      .maybeSingle();

    if (!contract) {
      return { error: "Access denied or contract not found.", logs: [], totalHours: 0 };
    }

    const { data: logs = [], error } = await adminClient
      .from("transactions")
      .select("*")
      .eq("contract_id", contractId)
      .eq("type", "time_log")
      .order("created_at", { ascending: false });

    if (error) return { error: error.message, logs: [], totalHours: 0 };

    const totalHours = (logs || []).reduce((acc: number, item: any) => acc + Number(item.amount || 0), 0);

    return { error: null, logs: logs || [], totalHours: Number(totalHours.toFixed(2)) };
  } catch (err: any) {
    return { error: err.message, logs: [], totalHours: 0 };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 18. Interview Management (Scheduling, Rescheduling, Cancellation)
// ─────────────────────────────────────────────────────────────────────────────

export async function scheduleInterview(
  invitationId: string,
  scheduledTime: string,
  timezone: string,
  notes?: string
) {
  try {
    const { user, flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { data: inv, error: invErr } = await adminClient
      .from("invitations")
      .select("*, projects(id, title), client:client_profiles!invitations_client_id_fkey(user_id)")
      .eq("id", invitationId)
      .eq("freelancer_id", flProfile.id)
      .maybeSingle();

    if (invErr || !inv) {
      return { error: "Invitation not found or access denied." };
    }

    const clientUserId = inv.client?.user_id;
    const meetingDetails = {
      scheduled_at: scheduledTime,
      timezone: timezone || "UTC",
      notes: notes?.trim() || "",
      provider: "Daily.co WebRTC (Pending Provider Configuration)",
      status: "confirmed",
    };

    // Update invitation status & metadata
    await adminClient
      .from("invitations")
      .update({
        status: "accepted",
        responded_at: new Date().toISOString(),
        message: `${inv.message || ""}\n\n[Scheduled Interview: ${new Date(scheduledTime).toLocaleString()} (${timezone})]`.trim(),
      })
      .eq("id", invitationId);

    // Notify client
    if (clientUserId) {
      await adminClient.from("notifications").insert({
        user_id: clientUserId,
        type: "interview_scheduled",
        title: "Interview Scheduled!",
        message: `${flProfile.full_name} scheduled the interview for "${inv.projects?.title}" on ${new Date(scheduledTime).toLocaleString()} (${timezone}).`,
        actionUrl: "/dashboard/client/invitations",
      });

      // Post in conversation thread
      const { data: conv } = await adminClient
        .from("conversations")
        .select("id")
        .or(`and(participant_1.eq.${user.id},participant_2.eq.${clientUserId}),and(participant_1.eq.${clientUserId},participant_2.eq.${user.id})`)
        .maybeSingle();

      if (conv?.id) {
        await adminClient.from("messages").insert({
          conversation_id: conv.id,
          sender_id: user.id,
          message_type: "text",
          content: `📅 Interview Confirmed: ${new Date(scheduledTime).toLocaleString()} (${timezone}).\nAgenda: ${notes || "Project scope and milestone planning"}\nVideo Meeting Provider: PENDING CONFIGURATION`,
        });
      }
    }

    revalidatePath("/dashboard/freelancer/invitations");
    return { error: null, success: true, meetingDetails };
  } catch (err: any) {
    return { error: err.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 19. Proposal Templates
// ─────────────────────────────────────────────────────────────────────────────

export interface ProposalTemplate {
  id: string;
  title: string;
  coverLetter: string;
  defaultDeliveryDays: number;
  category?: string;
  createdAt: string;
}

export async function getProposalTemplates() {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { data: rows = [], error } = await adminClient
      .from("portfolios")
      .select("*")
      .eq("freelancer_id", flProfile.id)
      .contains("skills", ["template:proposal"])
      .order("created_at", { ascending: false });

    if (error) return { error: error.message, templates: [] };

    const templates: ProposalTemplate[] = (rows || []).map((r: any) => {
      let meta: any = {};
      try {
        meta = JSON.parse(r.description || "{}");
      } catch {
        meta = { coverLetter: r.description };
      }
      return {
        id: r.id,
        title: r.title,
        coverLetter: meta.coverLetter || "",
        defaultDeliveryDays: meta.defaultDeliveryDays || 7,
        category: meta.category || "General",
        createdAt: r.created_at,
      };
    });

    return { error: null, templates };
  } catch (err: any) {
    return { error: err.message, templates: [] };
  }
}

export async function saveProposalTemplate(
  title: string,
  coverLetter: string,
  defaultDeliveryDays: number,
  templateId?: string
) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    if (!title || title.trim().length < 3) {
      return { error: "Please enter a template name." };
    }
    if (!coverLetter || coverLetter.trim().length < 20) {
      return { error: "Cover letter template content must be at least 20 characters." };
    }

    const meta = {
      coverLetter: coverLetter.trim(),
      defaultDeliveryDays: defaultDeliveryDays || 7,
    };

    if (templateId) {
      await adminClient
        .from("portfolios")
        .update({
          title: title.trim(),
          description: JSON.stringify(meta),
          updated_at: new Date().toISOString(),
        })
        .eq("id", templateId)
        .eq("freelancer_id", flProfile.id);
    } else {
      await adminClient.from("portfolios").insert({
        freelancer_id: flProfile.id,
        title: title.trim(),
        description: JSON.stringify(meta),
        skills: ["template:proposal"],
      });
    }

    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function deleteProposalTemplate(templateId: string) {
  try {
    const { flProfile, adminClient } = await getAuthenticatedFreelancer();

    const { error } = await adminClient
      .from("portfolios")
      .delete()
      .eq("id", templateId)
      .eq("freelancer_id", flProfile.id);

    if (error) return { error: error.message };
    return { error: null, success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}
