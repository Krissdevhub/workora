const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

// 1. Read environment
const env = fs.readFileSync('.env.local', 'utf8');
const envVars = Object.fromEntries(
  env.split('\n')
    .filter(l => l.includes('='))
    .map(l => {
      const idx = l.indexOf('=');
      const k = l.substring(0, idx).trim();
      const v = l.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
      return [k, v];
    })
);

const supabase = createClient(
  envVars.NEXT_PUBLIC_SUPABASE_URL,
  envVars.SUPABASE_SERVICE_ROLE_KEY
);

async function runTestSuite() {
  console.log('================================================================');
  console.log('  SAVED PROJECTS NAVIGATION & STATE END-TO-END AUDIT SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, desc) {
    total++;
    if (condition) {
      console.log(`[PASS] ${desc}`);
      passed++;
    } else {
      console.error(`[FAIL] ${desc}`);
      throw new Error(`Assertion failed: ${desc}`);
    }
  }

  // -------------------------------------------------------------
  // Test 1: Codebase Link & Navigation Route Verification
  // -------------------------------------------------------------
  console.log('--- Step 1: Auditing Saved Project Navigation Targets ---');
  const cardSource = fs.readFileSync(
    'src/app/dashboard/freelancer/saved-projects/SavedProjectCard.tsx',
    'utf8'
  );

  // Must not link to listing page
  assert(
    !cardSource.includes('href={`/dashboard/freelancer/projects`}'),
    'Title does NOT link to the generic listing page "/dashboard/freelancer/projects"'
  );

  // Must link directly to project detail route using actual project ID
  assert(
    cardSource.includes('/dashboard/freelancer/projects/${targetProjectId}'),
    'Title & Card navigate directly to "/dashboard/freelancer/projects/${targetProjectId}"'
  );

  // Must support card-level click navigation
  assert(
    cardSource.includes('onClick={handleCardClick}'),
    'Saved project card has an explicit click handler for card-level navigation'
  );

  // Must prevent event bubbling on buttons
  assert(
    cardSource.includes('e.stopPropagation()'),
    'Submit Proposal and Action buttons prevent event bubbling to preserve card navigation isolation'
  );

  const saveBtnSource = fs.readFileSync(
    'src/components/freelancer/SaveProjectButton.tsx',
    'utf8'
  );
  assert(
    saveBtnSource.includes('e.stopPropagation()'),
    'SaveProjectButton isolates click event with e.stopPropagation()'
  );

  // -------------------------------------------------------------
  // Test 2: Database Query & Actual Project ID Mapping
  // -------------------------------------------------------------
  console.log('\n--- Step 2: Querying Saved Projects & ID Consistency ---');
  // Find a test freelancer user anchor
  const { data: users } = await supabase.auth.admin.listUsers({ perPage: 1 });
  const testUserId = users?.users[0]?.id;
  assert(Boolean(testUserId), `Found test user anchor: ${testUserId}`);

  // Fetch an eligible published project
  const { data: eligibleProjects, error: epErr } = await supabase
    .from('projects')
    .select('id, title, status')
    .in('status', ['published', 'receiving_proposals'])
    .neq('visibility', 'early_access_sample')
    .not('description', 'ilike', '%[EARLY_ACCESS_SAMPLE]%')
    .not('title', 'ilike', 'Test %')
    .limit(1);

  assert(!epErr && eligibleProjects && eligibleProjects.length > 0, 'Found eligible published project in DB');
  const targetProject = eligibleProjects[0];
  console.log(`Target project for testing: "${targetProject.title}" (ID: ${targetProject.id})`);

  // -------------------------------------------------------------
  // Test 3: Test Saved and Unsaved States
  // -------------------------------------------------------------
  console.log('\n--- Step 3: Testing Saved & Unsaved Lifecycle in Supabase ---');

  // Ensure clean state first: remove if existing
  await supabase
    .from('saved_projects')
    .delete()
    .eq('user_id', testUserId)
    .eq('project_id', targetProject.id);

  // 3A: Check unsaved state
  const { data: unsavedCheck } = await supabase
    .from('saved_projects')
    .select('id')
    .eq('user_id', testUserId)
    .eq('project_id', targetProject.id)
    .maybeSingle();

  assert(!unsavedCheck, 'Unsaved state verified: No record exists in saved_projects');

  // 3B: Save the project
  const { data: savedRow, error: saveErr } = await supabase
    .from('saved_projects')
    .insert([{
      user_id: testUserId,
      project_id: targetProject.id
    }])
    .select()
    .single();

  assert(!saveErr && savedRow, `Saved state verified: Inserted bookmark with ID ${savedRow?.id}`);
  assert(savedRow.project_id === targetProject.id, 'Stored project_id matches actual target project UUID');

  // 3C: Query saved projects with join (mimicking getSavedProjects)
  const { data: joinedSaved, error: joinErr } = await supabase
    .from('saved_projects')
    .select(`
      id,
      project_id,
      created_at,
      project:projects (
        id,
        title,
        status,
        project_type
      )
    `)
    .eq('user_id', testUserId)
    .eq('project_id', targetProject.id)
    .single();

  assert(!joinErr && joinedSaved, 'Successfully queried saved project with joined project record');
  assert(joinedSaved.project?.id === targetProject.id, 'Joined project.id strictly equals target project UUID');

  // Computed destination route
  const targetRoute = `/dashboard/freelancer/projects/${joinedSaved.project.id}`;
  assert(
    targetRoute === `/dashboard/freelancer/projects/${targetProject.id}`,
    `Navigation route evaluates directly to "${targetRoute}"`
  );

  // 3D: Unsave the project
  const { error: deleteErr } = await supabase
    .from('saved_projects')
    .delete()
    .eq('id', savedRow.id);

  assert(!deleteErr, 'Successfully toggled off/unsaved the project');

  // Verify it is gone
  const { data: postDeleteCheck } = await supabase
    .from('saved_projects')
    .select('id')
    .eq('id', savedRow.id)
    .maybeSingle();

  assert(!postDeleteCheck, 'Confirmed bookmark removed: project is now back in unsaved state');

  console.log('\n================================================================');
  console.log(`  ALL ${passed}/${total} SAVED PROJECTS AUDIT CHECKS PASSED!`);
  console.log('================================================================\n');
}

runTestSuite().catch(err => {
  console.error('\nTest Suite Failed:', err);
  process.exit(1);
});

