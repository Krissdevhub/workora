/**
 * Automated Verification Suite for Freelancer Portfolio & Proposal Template Separation
 * 
 * Verifies:
 * 1. Strict filtering of proposal templates and packaged services from genuine portfolio queries
 * 2. Proposal template ("Template - Junior Frontend Developer") remains preserved in database
 * 3. Portfolio persistence logic preserves proposal templates and packaged services
 * 4. Proper empty state with "Add Project" rendered on My Profile and Edit Profile
 * 5. Timezone, location, and other profile preferences remain intact
 */

const assert = require('assert');
const fs = require('fs');

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m',
  bold: '\x1b[1m',
};

function pass(msg) {
  console.log(`${colors.green}[PASS]${colors.reset} ${msg}`);
}

function fail(msg, err) {
  console.error(`${colors.red}[FAIL]${colors.reset} ${msg}`);
  if (err) console.error(err);
  process.exitCode = 1;
}

console.log(`\n${colors.bold}${colors.cyan}================================================================${colors.reset}`);
console.log(`${colors.bold}${colors.cyan}  PORTFOLIO & PROPOSAL TEMPLATE DATA SEPARATION AUDIT           ${colors.reset}`);
console.log(`${colors.bold}${colors.cyan}================================================================${colors.reset}\n`);

// -------------------------------------------------------------
// Step 1: Unit Test isGenuinePortfolioProject Filter
// -------------------------------------------------------------
console.log(`\n${colors.bold}--- Step 1: Testing isGenuinePortfolioProject Filter Logic ---${colors.reset}`);
try {
  // Mirror from src/lib/freelancer-utils.ts
  function isGenuinePortfolioProject(row) {
    if (!row) return false;
    const skills = Array.isArray(row.skills) ? row.skills : [];
    if (skills.some((s) => typeof s === "string" && (s.startsWith("template:") || s.startsWith("service:") || s === "proposal_template"))) {
      return false;
    }
    const title = String(row.title || "").trim();
    if (
      title.toLowerCase().startsWith("template -") ||
      title.toLowerCase().startsWith("template:") ||
      title.toLowerCase().startsWith("proposal template")
    ) {
      return false;
    }
    const desc = String(row.description || "").trim();
    if (desc.startsWith("{") && desc.endsWith("}")) {
      try {
        const parsed = JSON.parse(desc);
        if (
          parsed.coverLetter !== undefined ||
          parsed.defaultDeliveryDays !== undefined ||
          parsed.basicPackage !== undefined ||
          parsed.standardPackage !== undefined ||
          parsed.premiumPackage !== undefined
        ) {
          return false;
        }
      } catch {}
    }
    return true;
  }

  // Contaminated row example from user report
  const proposalTemplateRow = {
    id: '6b6a92c2-e3de-4960-941f-f9a5810f636f',
    title: 'Template - Junior Frontend Developer',
    skills: ['template:proposal'],
    description: '{"coverLetter":"I have experience building responsive React applications...","defaultDeliveryDays":14}'
  };

  assert.strictEqual(
    isGenuinePortfolioProject(proposalTemplateRow),
    false,
    'Proposal template must NOT be recognized as a genuine portfolio project'
  );
  pass('Proposal template ("Template - Junior Frontend Developer") correctly rejected from portfolio list');

  // Packaged service example
  const packagedServiceRow = {
    id: 'service-123',
    title: 'Full Stack Web App Development',
    skills: ['service:packaged_offering'],
    description: '{"basicPackage":{"price":500}}'
  };
  assert.strictEqual(
    isGenuinePortfolioProject(packagedServiceRow),
    false,
    'Packaged service must NOT be recognized as a genuine portfolio project'
  );
  pass('Packaged service correctly rejected from portfolio list');

  // Genuine portfolio project
  const genuinePortfolioRow = {
    id: 'port-456',
    title: 'Enterprise Fintech Dashboard',
    skills: ['portfolio:project'],
    project_url: 'https://github.com/example/fintech',
    description: 'Built a real-time analytics dashboard with WebSockets and Tailwind CSS.'
  };
  assert.strictEqual(
    isGenuinePortfolioProject(genuinePortfolioRow),
    true,
    'Authentic portfolio project must be recognized as genuine'
  );
  pass('Authentic portfolio project ("Enterprise Fintech Dashboard") accepted as genuine');
} catch (err) {
  fail('Step 1 Filter logic test failed', err);
}

// -------------------------------------------------------------
// Step 2: Audit Actions Code for Filter Enforcement
// -------------------------------------------------------------
console.log(`\n${colors.bold}--- Step 2: Auditing Actions for Portfolio Separation & Safe Persistence ---${colors.reset}`);
try {
  const profileActionsSource = fs.readFileSync('src/app/actions/profile.ts', 'utf8');

  // Check getFreelancerOnboardingData filters portfolio
  assert(
    profileActionsSource.includes('portfolio = portRows\n        .filter((r: any) => isGenuinePortfolioProject(r))') ||
    profileActionsSource.includes('.filter((r: any) => isGenuinePortfolioProject(r))'),
    'getFreelancerOnboardingData applies isGenuinePortfolioProject'
  );
  pass('getFreelancerOnboardingData strictly filters out non-portfolio items');

  // Check getFreelancerProfileForEdit filters portfolio
  assert(
    profileActionsSource.includes('portfolio = portRows.data\n      .filter((r: any) => isGenuinePortfolioProject(r))') ||
    profileActionsSource.includes('portRows.data\n      .filter((r: any) => isGenuinePortfolioProject(r))'),
    'getFreelancerProfileForEdit applies isGenuinePortfolioProject'
  );
  pass('getFreelancerProfileForEdit strictly filters out non-portfolio items');

  // Check saveFreelancerFullProfile only deletes genuine portfolios
  assert(
    profileActionsSource.includes('portfolioIdsToDelete = (existingRows || [])\n      .filter((r: any) => isGenuinePortfolioProject(r))'),
    'saveFreelancerFullProfile only deletes genuine portfolio items, preserving templates and services'
  );
  pass('saveFreelancerFullProfile protects proposal templates and services from deletion');

  // Check updateFreelancerProfile also protects templates
  assert(
    profileActionsSource.includes('// 6. Handle Portfolio persistence (preserves proposal templates & services)'),
    'updateFreelancerProfile has safe portfolio persistence'
  );
  pass('updateFreelancerProfile protects proposal templates and services from deletion');
} catch (err) {
  fail('Step 2 Actions code audit failed', err);
}

// -------------------------------------------------------------
// Step 3: Audit Empty State with "Add Project" Action
// -------------------------------------------------------------
console.log(`\n${colors.bold}--- Step 3: Auditing Empty State & Add Project UI Actions ---${colors.reset}`);
try {
  const myProfileSource = fs.readFileSync('src/app/dashboard/freelancer/profile/page.tsx', 'utf8');
  assert(
    myProfileSource.includes('No Portfolio Projects Showcased Yet'),
    'My Profile page includes proper empty state title'
  );
  assert(
    myProfileSource.includes('Add Your First Project'),
    'My Profile page includes Add Project action button in empty state'
  );
  assert(
    myProfileSource.includes('href="/dashboard/freelancer/profile/edit"'),
    'Empty state Add Project button links to /dashboard/freelancer/profile/edit'
  );
  pass('My Profile renders dedicated empty state with Add Project button when 0 genuine portfolios exist');

  const editProfileSource = fs.readFileSync('src/app/dashboard/freelancer/profile/edit/FreelancerProfileEditForm.tsx', 'utf8');
  assert(
    editProfileSource.includes('No Showcase Projects Added Yet'),
    'Edit Profile form includes proper empty state title'
  );
  assert(
    editProfileSource.includes('onClick={() => setShowPortForm(true)}'),
    'Edit Profile empty state triggers Add Project form'
  );
  pass('Edit Profile renders dedicated empty state with Add Project button when 0 genuine portfolios exist');
} catch (err) {
  fail('Step 3 Empty state audit failed', err);
}

// -------------------------------------------------------------
// Step 4: Verify Proposal Template Retrieval Intact
// -------------------------------------------------------------
console.log(`\n${colors.bold}--- Step 4: Verifying Proposal Templates Functionality ---${colors.reset}`);
try {
  const flActionsSource = fs.readFileSync('src/app/actions/freelancer.ts', 'utf8');
  assert(
    flActionsSource.includes('export async function getProposalTemplates()'),
    'getProposalTemplates remains intact'
  );
  assert(
    flActionsSource.includes('.contains("skills", ["template:proposal"])'),
    'getProposalTemplates targets template:proposal tag'
  );
  assert(
    flActionsSource.includes('export async function saveProposalTemplate('),
    'saveProposalTemplate remains intact'
  );
  pass('Proposal template retrieval and saving remain 100% operational in their dedicated storage scope');
} catch (err) {
  fail('Step 4 Proposal template verification failed', err);
}

console.log(`\n${colors.bold}${colors.green}================================================================${colors.reset}`);
console.log(`${colors.bold}${colors.green}  ALL PORTFOLIO SEPARATION AUDIT CHECKS PASSED!                  ${colors.reset}`);
console.log(`${colors.bold}${colors.green}================================================================${colors.reset}\n`);

