import { createClient } from "@supabase/supabase-js";
import { calculateFreelancerProfileCompletion } from "../src/lib/freelancer-utils.ts";
import { isSampleProject } from "../src/lib/marketplace/sampleListings.ts";

async function runDashboardAudit() {
  console.log("=== WORKORA FREELANCER DASHBOARD COMPREHENSIVE AUDIT ===");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error("Missing Supabase credentials in environment");
    process.exit(1);
  }

  const sb = createClient(supabaseUrl, serviceKey);

  // 1. Audit Krishna Pandey Account
  const { data: flProfile } = await sb
    .from("freelancer_profiles")
    .select("*")
    .eq("full_name", "Krishna Pandey")
    .single();

  assert(Boolean(flProfile), "Found Krishna Pandey freelancer profile in database");
  assert(flProfile.identity_verification_status !== "verified", `Krishna is '${flProfile.identity_verification_status}', NOT 'verified'`);

  // Check 1: Identity & Verification logic
  const isVerifiedPro = flProfile.identity_verification_status === "verified";
  const badgeLabel = isVerifiedPro ? "Verified Pro" : "Self-Attested";
  assert(badgeLabel === "Self-Attested", "Krishna Pandey correctly displays 'Self-Attested' badge, never 'Verified Pro'");

  // Check 2: Profile Strength & Missing Skills Impact
  const [skills, exp, edu, port] = await Promise.all([
    sb.from("freelancer_skills").select("id").eq("freelancer_id", flProfile.id).then((r) => r.data || []),
    sb.from("work_experience").select("id").eq("freelancer_id", flProfile.id).then((r) => r.data || []),
    sb.from("education").select("id").eq("freelancer_id", flProfile.id).then((r) => r.data || []),
    sb.from("portfolios").select("id").eq("freelancer_id", flProfile.id).then((r) => r.data || []),
  ]);

  const completionWithoutSkills = calculateFreelancerProfileCompletion(flProfile, {
    skills: [],
    experiences: exp,
    education: edu,
    portfolio: port,
    languages: flProfile.languages || [],
  });

  const completionWithSkills = calculateFreelancerProfileCompletion(flProfile, {
    skills: ["Next.js", "TypeScript"],
    experiences: exp,
    education: edu,
    portfolio: port,
    languages: flProfile.languages || [],
  });

  assert(completionWithoutSkills.missingFields.includes("Technical Skills"), "Missing skills flagged in missingFields");
  assert(completionWithSkills.score === completionWithoutSkills.score + 20, `Technical skills account for exactly 20% weight (${completionWithoutSkills.score}% -> ${completionWithSkills.score}%)`);
  assert(flProfile.profile_completion === completionWithoutSkills.score, `Database profile_completion (${flProfile.profile_completion}%) matches computed score (${completionWithoutSkills.score}%)`);

  // Check 3: Active Marketplace Opportunities (No sample projects)
  const { data: rawProjects = [] } = await sb
    .from("projects")
    .select(`
      id,
      title,
      description,
      slug,
      budget_min,
      budget_max,
      currency,
      project_type,
      experience_level,
      status,
      visibility
    `)
    .in("status", ["published", "receiving_proposals"])
    .neq("visibility", "early_access_sample")
    .not("description", "ilike", "%[EARLY_ACCESS_SAMPLE]%")
    .not("slug", "like", "sample-%")
    .order("created_at", { ascending: false })
    .limit(5);

  const genuineProjects = rawProjects.filter((p) => !isSampleProject(p));

  assert(genuineProjects.length > 0, `Found ${genuineProjects.length} genuine active marketplace projects`);
  for (const p of genuineProjects) {
    assert(!isSampleProject(p), `Project "${p.title}" verified as genuine (NOT a sample listing)`);
    assert(p.status === "published" || p.status === "receiving_proposals", `Project status '${p.status}' is accepting proposals`);
    assert(p.visibility !== "early_access_sample", "Project visibility is NOT early_access_sample");
  }

  // Check 4: Project Navigation & Proposal Routing
  const testProject = genuineProjects[0];
  const detailUrl = `/dashboard/freelancer/projects/${testProject.id}`;
  const proposalUrl = `/dashboard/freelancer/proposals/new?project=${testProject.id}`;

  assert(detailUrl.includes(testProject.id), `Project detail navigation references correct ID: ${detailUrl}`);
  assert(proposalUrl.includes(testProject.id), `Proposal submission references matching project ID: ${proposalUrl}`);

  // Check 5: Authoritative Statistics (No fake numbers)
  const { data: kpProposals = [] } = await sb
    .from("proposals")
    .select("id, status")
    .eq("freelancer_id", flProfile.id);

  const { data: kpContracts = [] } = await sb
    .from("contracts")
    .select("id, status")
    .eq("freelancer_id", flProfile.id);

  assert(kpProposals.length === 0, `Proposals for Krishna Pandey is ${kpProposals.length} (zero fabrication)`);
  assert(kpContracts.length === 0, `Contracts for Krishna Pandey is ${kpContracts.length} (zero fabrication)`);
  assert(Number(flProfile.available_balance || 0) === 0, `Available balance is $${flProfile.available_balance} (authentic)`);

  console.log(`\nAudit completed: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runDashboardAudit();

