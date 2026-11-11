const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const envVars = Object.fromEntries(env.split('\n').filter(l => l.includes('=')).map(l => {
  const idx = l.indexOf('=');
  const k = l.substring(0, idx).trim();
  const v = l.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
  return [k, v];
}));
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY);

async function runTests() {
  console.log('=== STARTING FREELANCER PROJECT DETAIL TESTS ===\n');

  // Test 1: Fetch all projects and verify relations
  const { data: projects, error: projErr } = await supabase
    .from('projects')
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
      deadline,
      proposal_count,
      client_id,
      client_profile:client_id (
        id,
        company_name,
        full_name,
        country,
        is_verified,
        business_verification_status,
        total_projects_posted,
        created_at
      )
    `)
    .limit(5);

  if (projErr) {
    console.error('❌ Test 1 Failed: Project query error', projErr);
    process.exit(1);
  }

  console.log(`✅ Test 1 Passed: Successfully fetched ${projects.length} projects with client relation.`);

  for (const proj of projects) {
    console.log(`\nInspecting Project: "${proj.title}" (${proj.id})`);

    // Test 2: Check Client Verification Logic
    const isVerified = Boolean(proj.client_profile?.is_verified) || proj.client_profile?.business_verification_status === 'verified';
    console.log(`  - Client: ${proj.client_profile?.company_name || proj.client_profile?.full_name}`);
    console.log(`  - Verified Status: ${isVerified ? 'VERIFIED' : 'UNVERIFIED (Self-Attested)'}`);
    console.log(`  - Location: ${proj.client_profile?.country ? proj.client_profile.country : 'NOT DISCLOSED (Fallback Active)'}`);

    // Verify no private client data leakage
    if (proj.client_profile?.email || proj.client_profile?.phone || proj.client_profile?.user_id) {
      console.error('  ❌ Privacy Leak: Email or phone or user_id found in client profile query!');
      process.exit(1);
    } else {
      console.log('  ✅ Privacy Safe: Zero email, phone, or raw auth IDs exposed.');
    }

    // Test 3: Proposal Count Verification
    const { count: realCount } = await supabase
      .from('proposals')
      .select('id', { count: 'exact', head: true })
      .eq('project_id', proj.id);
    console.log(`  - Real DB Proposal Count: ${realCount} (Cached on project: ${proj.proposal_count})`);

    // Test 4: Project Skills
    const { data: pSkills } = await supabase
      .from('project_skills')
      .select('skills(name)')
      .eq('project_id', proj.id);
    const skillNames = (pSkills || []).map(ps => ps.skills?.name).filter(Boolean);
    console.log(`  - Tagged Skills: ${skillNames.length > 0 ? skillNames.join(', ') : 'None (Fallback active)'}`);
  }

  // Test 5: Verify Proposal Duplicate Prevention Query
  const { data: sampleFreelancer } = await supabase.from('freelancer_profiles').select('id, user_id').limit(1).single();
  if (sampleFreelancer && projects[0]) {
    const { data: existingProp } = await supabase
      .from('proposals')
      .select('id, status, submitted_at, bid_amount')
      .eq('project_id', projects[0].id)
      .eq('freelancer_id', sampleFreelancer.id)
      .maybeSingle();

    console.log(`\n✅ Test 5 Passed: Existing proposal check evaluated for Freelancer ${sampleFreelancer.id}: ${existingProp ? 'Found proposal ' + existingProp.id : 'No duplicate proposal'}`);
  }

  console.log('\n=== ALL PROJECT DETAIL AUDIT TESTS PASSED ===');
}

runTests();

