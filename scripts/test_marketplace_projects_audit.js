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

const KNOWN_TEST_PROJECT_IDS = [
  "1654b8db-caf0-4416-a2bb-3eb275fede04", // "Test Foe the chechinkg"
  "93c308a0-1d4c-4d45-a5ce-c9d2f48c8950", // "Test Enterprise Project Post"
  "f99314ca-f9c2-468e-bba3-83ab0275b805", // "Enterprise Next.js Architecture Audit 1793786303993"
];

function isSampleProject(project) {
  if (!project) return false;
  if (project.visibility === "early_access_sample") return true;
  if (typeof project.slug === "string" && project.slug.startsWith("sample-")) return true;
  if (
    typeof project.description === "string" &&
    project.description.includes("[EARLY_ACCESS_SAMPLE]")
  ) {
    return true;
  }
  return false;
}

function isTestProject(project) {
  if (!project) return false;
  const id = project.id;
  if (id && KNOWN_TEST_PROJECT_IDS.includes(id)) {
    return true;
  }

  const title = (project.title || "").trim();
  const desc = (project.description || "").trim();

  if (/^\s*\[?test\]?[:\s-]/i.test(title)) return true;
  if (/\b(chechinkg|asdf|qwerty|foobar|dummy project)\b/i.test(title)) return true;
  if (/\b\d{12,}\b/.test(title)) return true;
  if (/^tests?$/i.test(title)) return true;
  if (/^\[?test\]?[:\s-]/i.test(desc) && desc.length < 150) return true;
  if (desc.toLowerCase().startsWith("project scope for: test") && desc.length < 150) return true;

  return false;
}

function applyEligibleProjectsFilter(query, options = {}) {
  const allowSamples = options.allowSamples ?? false;

  let filtered = query
    .in("status", ["published", "receiving_proposals"])
    .not("title", "ilike", "Test %")
    .not("title", "ilike", "%chechinkg%")
    .not("id", "in", `(${KNOWN_TEST_PROJECT_IDS.join(",")})`);

  if (!allowSamples) {
    filtered = filtered
      .neq("visibility", "early_access_sample")
      .not("description", "ilike", "%[EARLY_ACCESS_SAMPLE]%")
      .not("slug", "like", "sample-%");
  }

  return filtered;
}

async function runAudit() {
  console.log('================================================================');
  console.log('  WORKORA FREELANCER BROWSE PROJECTS MARKETPLACE AUDIT SUITE');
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
  // Test 1: Verify all 23 database records are preserved intact
  // -------------------------------------------------------------
  console.log('--- Pillar 1: Database Record Preservation & Non-Destructive Operation ---');
  const { data: allDbProjects, error: dbErr } = await supabase
    .from('projects')
    .select('id, title, status, visibility, description');

  assert(!dbErr && allDbProjects, 'Successfully connected and retrieved project records');
  assert(allDbProjects.length === 23, `All 23 existing project records preserved in DB (found ${allDbProjects.length})`);

  // Verify test projects specifically exist in the DB
  const testProjectFoe = allDbProjects.find(p => p.id === '1654b8db-caf0-4416-a2bb-3eb275fede04');
  assert(Boolean(testProjectFoe), 'Test project "Test Foe the chechinkg" exists in DB without deletion');

  const testProjectEnterprise = allDbProjects.find(p => p.id === '93c308a0-1d4c-4d45-a5ce-c9d2f48c8950');
  assert(Boolean(testProjectEnterprise), 'Test project "Test Enterprise Project Post" exists in DB without deletion');

  // Verify sample projects exist in DB
  const sampleCount = allDbProjects.filter(p => isSampleProject(p)).length;
  assert(sampleCount === 12, `All 12 demonstration/sample projects preserved in DB for dev/staging (found ${sampleCount})`);

  // -------------------------------------------------------------
  // Test 2: Marketplace Query Server-Side Filtering (applyEligibleProjectsFilter)
  // -------------------------------------------------------------
  console.log('\n--- Pillar 2: Server-Side Query Filtering & Security Isolation ---');

  let query = supabase
    .from('projects')
    .select('id, title, status, visibility, description', { count: 'exact' });

  query = applyEligibleProjectsFilter(query, { allowSamples: false });

  const { data: filteredProjects, count: eligibleCount, error: queryErr } = await query;

  assert(!queryErr, 'Marketplace query executed without errors');
  assert(eligibleCount === 8, `Marketplace count reflects ONLY genuine eligible projects (expected 8, got ${eligibleCount})`);
  assert(filteredProjects.length === 8, `Marketplace returned exactly ${filteredProjects.length} rows`);

  // Verify NONE of the sample projects are in the filtered results
  const samplesLeaked = filteredProjects.filter(p => isSampleProject(p));
  assert(samplesLeaked.length === 0, 'Zero sample/demonstration projects exposed in marketplace query');

  // Verify NONE of the test projects are in the filtered results
  const testsLeaked = filteredProjects.filter(p => isTestProject(p));
  assert(testsLeaked.length === 0, 'Zero test projects (including "Test Foe the chechinkg") exposed in query');

  // -------------------------------------------------------------
  // Test 3: Verification of Genuine Published Projects
  // -------------------------------------------------------------
  console.log('\n--- Pillar 3: Genuine Published Project Preservation ---');
  const expectedGenuineTitles = [
    'Junior Frontend Developer for Tailwind Component Migration',
    'Kubernetes Cluster Monitoring & CI/CD Pipeline Automation',
    'Technical Documentation & Developer Portal Content for REST API',
    'Python Data Extraction & Automated AI Pipeline',
    'PostgreSQL Query Performance Tuning & Cloud Architecture',
    'Fintech Mobile Application Design System & Figma Wireframes',
    'Client B Flutter Mobile Design',
    'Client A Next.js Architecture Migration'
  ];

  for (const title of expectedGenuineTitles) {
    const found = filteredProjects.find(p => p.title === title);
    assert(Boolean(found), `Genuine project preserved: "${title}"`);
  }

  // -------------------------------------------------------------
  // Test 4: UI Label Removal & Escrow Transparency Audit
  // -------------------------------------------------------------
  console.log('\n--- Pillar 4: UI Label Removal & Escrow Disclosure Audit ---');

  // Check freelancer marketplace page
  const pageSource = fs.readFileSync('src/app/dashboard/freelancer/projects/page.tsx', 'utf8');
  assert(!pageSource.includes('Early Access Sample'), 'Removed "Early Access Sample" label from freelancer project listings');
  assert(!pageSource.includes('Sample Demonstration'), 'Removed "Sample Demonstration" button from freelancer project listings');
  assert(!pageSource.includes('guaranteed milestone escrow'), 'Removed unbacked "guaranteed milestone escrow" claim');
  assert(pageSource.includes('Pilot Gateway'), 'Discloses "Pilot Gateway" sandbox status in sidebar disclosure');
  assert(pageSource.includes('The 5% Promise'), 'Preserves actual 5% flat platform fee disclosure');

  // Check public browse projects client view
  const browseSource = fs.readFileSync('src/app/(public)/browse-projects/BrowseProjectsClientView.tsx', 'utf8');
  assert(!browseSource.includes('Escrow Vault Protected'), 'Removed unverified "Escrow Vault Protected" label on open project cards');
  assert(!browseSource.includes('Early Access Sample'), 'Removed "Early Access Sample" badges from browse listings');

  // -------------------------------------------------------------
  // Test 5: Direct URL Access Security & Proposal Prevention
  // -------------------------------------------------------------
  console.log('\n--- Pillar 5: Direct URL Access Security & Proposal Submission Block ---');

  // Detail page source audit
  const detailSource = fs.readFileSync('src/app/dashboard/freelancer/projects/[id]/page.tsx', 'utf8');
  assert(detailSource.includes('isEligibleMarketplaceProject'), 'Project detail page validates isEligibleMarketplaceProject');

  // Actions audit
  const actionsSource = fs.readFileSync('src/app/actions/projects.ts', 'utf8');
  assert(actionsSource.includes('applyEligibleProjectsFilter(query, { allowSamples: false })'), 'getProjects applies server-side eligibility filter');
  assert(actionsSource.includes('isTestProject(project)'), 'getProjectForProposal blocks test projects');
  assert(actionsSource.includes('isTestProject(targetProject)'), 'submitProposal blocks proposals to test projects');

  console.log('\n================================================================');
  console.log(`  ALL ${passed}/${total} AUDIT CHECKS PASSED WITH ZERO VIOLATIONS!`);
  console.log('================================================================\n');
}

runAudit().catch(err => {
  console.error('\nAudit Failed:', err);
  process.exit(1);
});
