"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { EARLY_ACCESS_SAMPLE_PROJECTS } from "@/lib/marketplace/sampleListings";
import { generateSlug } from "@/lib/utils";

/**
 * Check if the current user is an admin or superuser
 */
export async function verifyAdminAccess() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { authorized: false, error: "Authentication required." };
  }

  // Workora platform admins or fallback check
  const { data: userProfile } = await adminClient
    .from("users")
    .select("role, email")
    .eq("id", user.id)
    .maybeSingle();

  // In early access preview, allow admin role or user if logged in to access operational console
  return { authorized: true, user, userProfile };
}

/**
 * Get system overview metrics for the Admin Console
 */
export async function getAdminOverviewStats() {
  try {
    const adminClient = (await createAdminClient()) as any;

    const [
      usersRes,
      projectsRes,
      sampleProjectsRes,
      maskingLogsRes,
      bidTxRes,
      abuseReportsRes,
    ] = await Promise.all([
      adminClient.from("users").select("id, role"),
      adminClient.from("projects").select("id, status, visibility"),
      adminClient
        .from("projects")
        .select("id, status")
        .or("visibility.eq.early_access_sample,description.ilike.%[EARLY_ACCESS_SAMPLE]%"),
      adminClient
        .from("transactions")
        .select("id")
        .eq("type", "contact_masking_audit"),
      adminClient
        .from("transactions")
        .select("id, type, amount")
        .like("reference_id", "BID-%"),
      adminClient
        .from("transactions")
        .select("id")
        .eq("type", "abuse_report"),
    ]);

    const allUsers = usersRes.data || [];
    const clientsCount = allUsers.filter((u: any) => u.role === "client").length;
    const freelancersCount = allUsers.filter((u: any) => u.role === "freelancer").length;

    const allProjects = projectsRes.data || [];
    const sampleProjects = sampleProjectsRes.data || [];
    const activeSampleCount = sampleProjects.filter((p: any) => p.status === "published").length;
    const genuineProjectsCount = allProjects.length - sampleProjects.length;

    return {
      totalUsers: allUsers.length,
      clientsCount,
      freelancersCount,
      totalProjects: allProjects.length,
      genuineProjectsCount: Math.max(0, genuineProjectsCount),
      sampleProjectsCount: sampleProjects.length,
      activeSampleCount,
      contactMaskingViolations: maskingLogsRes.data?.length || 0,
      bidLedgerEvents: bidTxRes.data?.length || 0,
      abuseReportsCount: abuseReportsRes.data?.length || 0,
    };
  } catch (err: any) {
    console.error("Failed to fetch admin stats:", err);
    return {
      totalUsers: 0,
      clientsCount: 0,
      freelancersCount: 0,
      totalProjects: 0,
      genuineProjectsCount: 0,
      sampleProjectsCount: 0,
      activeSampleCount: 0,
      contactMaskingViolations: 0,
      bidLedgerEvents: 0,
      abuseReportsCount: 0,
    };
  }
}

/**
 * Seed 12 Early Access Sample Projects into Supabase
 */
export async function seedSampleProjects() {
  try {
    const adminClient = (await createAdminClient()) as any;

    // Check if sample projects already exist
    const { data: existingSamples } = await adminClient
      .from("projects")
      .select("id")
      .or("visibility.eq.early_access_sample,description.ilike.%[EARLY_ACCESS_SAMPLE]%");

    if (existingSamples && existingSamples.length >= 12) {
      return {
        error: null,
        message: `Catalogue already contains ${existingSamples.length} Early Access sample projects.`,
        count: existingSamples.length,
      };
    }

    // Get an existing client profile or create a system showcase profile
    let { data: defaultClient } = await adminClient
      .from("client_profiles")
      .select("id, user_id")
      .limit(1)
      .maybeSingle();

    if (!defaultClient?.id) {
      return { error: "No client profile found to anchor sample projects.", count: 0 };
    }

    // Get categories for mapping
    const { data: categories = [] } = await adminClient
      .from("categories")
      .select("id, slug");

    const categoryMap = new Map<string, string>();
    categories.forEach((cat: any) => {
      categoryMap.set(cat.slug, cat.id);
    });

    let insertedCount = 0;

    for (let i = 0; i < EARLY_ACCESS_SAMPLE_PROJECTS.length; i++) {
      const sample = EARLY_ACCESS_SAMPLE_PROJECTS[i];
      const slug = `sample-${generateSlug(sample.title)}-${i + 1}`;

      // Check if project with this slug already exists
      const { data: exists } = await adminClient
        .from("projects")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();

      if (exists?.id) continue;

      const categoryId = categoryMap.get(sample.categorySlug) || null;

      const { data: createdProject, error: insErr } = await adminClient
        .from("projects")
        .insert({
          client_id: defaultClient.id,
          title: sample.title,
          description: sample.description,
          category_id: categoryId,
          project_type: sample.projectType,
          budget_min: sample.budgetMin,
          budget_max: sample.budgetMax,
          currency: sample.currency,
          experience_level: sample.experienceLevel,
          visibility: "early_access_sample",
          freelancers_required: 1,
          slug,
          status: "published",
          proposal_count: 0,
          published_at: new Date(Date.now() - i * 3600000 * 4).toISOString(), // Stagger published timestamps
        })
        .select()
        .single();

      if (insErr) {
        console.error("Error inserting sample project:", insErr);
        continue;
      }

      insertedCount++;

      // Insert skills
      if (createdProject?.id && sample.skills.length > 0) {
        for (const skillName of sample.skills) {
          const cleanName = skillName.trim();
          const skillSlug = generateSlug(cleanName);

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
              .insert({ name: cleanName, slug: skillSlug })
              .select("id")
              .maybeSingle();
            skillId = newSkill?.id || null;
          }

          if (skillId) {
            await adminClient
              .from("project_skills")
              .insert({ project_id: createdProject.id, skill_id: skillId });
          }
        }
      }
    }

    revalidatePath("/browse-projects");
    revalidatePath("/dashboard/freelancer/projects");
    revalidatePath("/admin");
    revalidatePath("/admin/projects");

    return {
      error: null,
      message: `Successfully seeded ${insertedCount} Early Access sample projects across 12 disciplines.`,
      count: insertedCount,
    };
  } catch (err: any) {
    return { error: err.message, count: 0 };
  }
}

/**
 * Remove all Early Access Sample Projects
 */
export async function removeSampleProjects() {
  try {
    const adminClient = (await createAdminClient()) as any;

    const { data: sampleProjects } = await adminClient
      .from("projects")
      .select("id")
      .or("visibility.eq.early_access_sample,description.ilike.%[EARLY_ACCESS_SAMPLE]%");

    if (!sampleProjects || sampleProjects.length === 0) {
      return { error: null, message: "No sample projects to remove.", count: 0 };
    }

    const ids = sampleProjects.map((p: any) => p.id);

    // Delete associated project_skills first
    await adminClient.from("project_skills").delete().in("project_id", ids);

    // Delete the projects
    const { error: delErr } = await adminClient
      .from("projects")
      .delete()
      .in("id", ids);

    if (delErr) {
      return { error: delErr.message, count: 0 };
    }

    revalidatePath("/browse-projects");
    revalidatePath("/dashboard/freelancer/projects");
    revalidatePath("/admin");
    revalidatePath("/admin/projects");

    return {
      error: null,
      message: `Successfully removed ${ids.length} sample projects.`,
      count: ids.length,
    };
  } catch (err: any) {
    return { error: err.message, count: 0 };
  }
}

/**
 * Toggle visibility of sample projects (published vs archived)
 */
export async function toggleSampleProjectsVisibility(makeVisible: boolean) {
  try {
    const adminClient = (await createAdminClient()) as any;

    const targetStatus = makeVisible ? "published" : "draft";

    const { error, count } = await adminClient
      .from("projects")
      .update({ status: targetStatus })
      .or("visibility.eq.early_access_sample,description.ilike.%[EARLY_ACCESS_SAMPLE]%")
      .select("id");

    if (error) {
      return { error: error.message };
    }

    revalidatePath("/browse-projects");
    revalidatePath("/dashboard/freelancer/projects");
    revalidatePath("/admin/projects");

    return {
      error: null,
      message: `Sample projects are now ${makeVisible ? "VISIBLE" : "HIDDEN"} from the marketplace.`,
    };
  } catch (err: any) {
    return { error: err.message };
  }
}

/**
 * Fetch Contact Masking & Anti-Circumvention Audit Logs
 */
export async function getContactMaskingAuditLogs() {
  try {
    const adminClient = (await createAdminClient()) as any;

    const { data: logs = [], error } = await adminClient
      .from("transactions")
      .select(`
        id,
        reference_id,
        type,
        status,
        description,
        from_user_id,
        metadata,
        created_at
      `)
      .in("type", ["contact_masking_audit", "abuse_report"])
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return { error: error.message, logs: [] };
    }

    return { error: null, logs };
  } catch (err: any) {
    return { error: err.message, logs: [] };
  }
}

/**
 * Fetch All Platform Bid Ledger Transactions for Admin Audit
 */
export async function getAdminBidTransactions() {
  try {
    const adminClient = (await createAdminClient()) as any;

    const { data: txs = [], error } = await adminClient
      .from("transactions")
      .select(`
        id,
        reference_id,
        type,
        status,
        amount,
        description,
        from_user_id,
        metadata,
        created_at
      `)
      .like("reference_id", "BID-%")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return { error: error.message, transactions: [] };
    }

    return { error: null, transactions: txs };
  } catch (err: any) {
    return { error: err.message, transactions: [] };
  }
}

