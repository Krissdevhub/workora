import { createClient } from "@supabase/supabase-js";
import { EARLY_ACCESS_SAMPLE_PROJECTS } from "../src/lib/marketplace/sampleListings.ts";

function generateSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
}

async function run() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error("Missing SUPABASE env vars");
    process.exit(1);
  }

  const sb = createClient(supabaseUrl, serviceKey);

  // 1. Get default client profile to anchor projects
  const { data: clients } = await sb.from("client_profiles").select("id").limit(1);
  const clientId = clients?.[0]?.id;

  if (!clientId) {
    console.error("No client found");
    process.exit(1);
  }

  // 2. Get categories
  const { data: categories = [] } = await sb.from("categories").select("id, slug");
  const catMap = new Map();
  categories.forEach((c) => catMap.set(c.slug, c.id));

  console.log(`Seeding up to ${EARLY_ACCESS_SAMPLE_PROJECTS.length} sample listings...`);

  let count = 0;
  for (let i = 0; i < EARLY_ACCESS_SAMPLE_PROJECTS.length; i++) {
    const s = EARLY_ACCESS_SAMPLE_PROJECTS[i];
    const slug = `sample-${generateSlug(s.title)}-${i + 1}`;

    const { data: exists } = await sb.from("projects").select("id").eq("slug", slug).maybeSingle();
    if (exists?.id) {
      console.log(`Project ${slug} already exists, skipping.`);
      continue;
    }

    const catId = catMap.get(s.categorySlug) || null;

    const { data: inserted, error: insErr } = await sb.from("projects").insert({
      client_id: clientId,
      title: s.title,
      description: s.description,
      category_id: catId,
      project_type: s.projectType,
      budget_min: s.budgetMin,
      budget_max: s.budgetMax,
      currency: s.currency,
      experience_level: s.experienceLevel,
      visibility: "early_access_sample",
      freelancers_required: 1,
      slug,
      status: "published",
      proposal_count: 0,
      published_at: new Date(Date.now() - i * 3600000 * 4).toISOString(),
    }).select().single();

    if (insErr) {
      console.error(`Failed to insert sample ${s.title}:`, insErr);
      continue;
    }

    count++;
    console.log(`Inserted sample ${count}: ${s.title}`);

    // Insert skills
    for (const skillName of s.skills) {
      const clean = skillName.trim();
      const skillSlug = generateSlug(clean);

      let { data: skill } = await sb.from("skills").select("id").eq("slug", skillSlug).maybeSingle();
      if (!skill?.id) {
        const { data: newSkill } = await sb.from("skills").insert({ name: clean, slug: skillSlug }).select("id").single();
        skill = newSkill;
      }

      if (skill?.id) {
        await sb.from("project_skills").insert({ project_id: inserted.id, skill_id: skill.id });
      }
    }
  }

  console.log(`Finished! Seeded ${count} projects successfully.`);
}

run();
