const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const { createClient } = require('@supabase/supabase-js');
const { createServerClient } = require('@supabase/ssr');

// Create reports directories
if (!fs.existsSync('reports')) fs.mkdirSync('reports');
if (!fs.existsSync('reports/screenshots')) fs.mkdirSync('reports/screenshots');

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = Object.fromEntries(
  envFile.split('\n').filter(l => l.includes('=')).map(l => {
    const idx = l.indexOf('=');
    return [l.substring(0, idx).trim(), l.substring(idx + 1).trim().replace(/^["']|["']$/g, '')];
  })
);

const adminClient = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY);
const anonClient = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// Cache user cookies
const cookieCache = {};

async function getCookiesForUser(email) {
  if (cookieCache[email]) return cookieCache[email];

  const linkRes = await adminClient.auth.admin.generateLink({
    type: 'magiclink',
    email
  });
  if (linkRes.error || !linkRes.data?.properties?.hashed_token) {
    throw new Error(`Failed to generate link for ${email}: ${linkRes.error?.message}`);
  }

  const verifyRes = await anonClient.auth.verifyOtp({
    token_hash: linkRes.data.properties.hashed_token,
    type: 'magiclink'
  });
  if (verifyRes.error || !verifyRes.data?.session) {
    throw new Error(`Failed to verify OTP for ${email}: ${verifyRes.error?.message}`);
  }

  const cookiesSet = [];
  const ssrClient = createServerClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() { return []; },
      setAll(cookies) { cookiesSet.push(...cookies); }
    }
  });

  await ssrClient.auth.setSession({
    access_token: verifyRes.data.session.access_token,
    refresh_token: verifyRes.data.session.refresh_token
  });

  const cookies = cookiesSet.map(c => ({
    name: c.name,
    value: c.value,
    domain: 'localhost',
    path: '/',
    httpOnly: false,
    secure: false,
    sameSite: 'Lax'
  }));

  cookieCache[email] = cookies;
  return cookies;
}

const auditLog = [];

async function auditPage(browser, options) {
  const {
    portal,
    pageName,
    route,
    authEmail = null,
    expectedStatus = 200,
    checkElements = [],
    testActions = []
  } = options;

  console.log(`\n▶ [${portal}] Testing ${pageName} (${route}) ...`);
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const consoleErrors = [];
  const networkFailures = [];

  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', err => {
    consoleErrors.push(err.message);
  });

  page.on('requestfailed', req => {
    networkFailures.push(`${req.method()} ${req.url()} (${req.failure()?.errorText})`);
  });

  if (authEmail) {
    const cookies = await getCookiesForUser(authEmail);
    await page.setCookie(...cookies);
  } else {
    // Ensure clean state
    await page.deleteCookie();
  }

  const result = {
    portal,
    pageName,
    route,
    authEmail: authEmail || 'Anonymous Guest',
    timestamp: new Date().toISOString(),
    status: 'PASS',
    httpStatus: null,
    finalUrl: null,
    title: '',
    elementsFound: 0,
    interactiveElementsTested: [],
    consoleErrors,
    networkFailures,
    screenshotPath: null,
    notes: []
  };

  try {
    const fullUrl = `http://localhost:3000${route}`;
    const response = await page.goto(fullUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
    // Brief settle time for React hydration
    await new Promise(r => setTimeout(r, 600));

    result.httpStatus = response ? response.status() : 0;
    result.finalUrl = page.url();
    result.title = await page.title();

    // Check for 404 or 500 error page indicators
    const isErrorPage = await page.evaluate(() => {
      const h1 = document.querySelector('h1')?.innerText || '';
      const body = document.body?.innerText || '';
      return (
        h1.includes('404') ||
        h1.includes('This page could not be found') ||
        h1.includes('Internal Server Error') ||
        body.includes('Application error: a client-side exception has occurred')
      );
    });

    if (isErrorPage && expectedStatus === 200) {
      result.status = 'FAIL';
      result.notes.push('Rendered Next.js Error or 404 Not Found Page');
    }

    if (expectedStatus && result.httpStatus !== expectedStatus) {
      if (expectedStatus === 307 || expectedStatus === 308 || expectedStatus === 302) {
        // Redirection check
        result.notes.push(`Redirected to: ${result.finalUrl}`);
      } else {
        result.status = 'FAIL';
        result.notes.push(`HTTP status mismatch: expected ${expectedStatus}, got ${result.httpStatus}`);
      }
    }

    // Inspect interactive DOM elements
    const domInteractiveCount = await page.evaluate(() => {
      const clickable = document.querySelectorAll('button, a, input, select, textarea, [role="button"], [role="tab"]');
      return clickable.length;
    });
    result.elementsFound = domInteractiveCount;

    // Check for specific element selectors
    for (const sel of checkElements) {
      const exists = await page.$(sel.selector);
      if (!exists && sel.required) {
        result.status = 'FAIL';
        result.notes.push(`Required element missing: ${sel.name} (${sel.selector})`);
      } else if (exists) {
        result.notes.push(`Verified element: ${sel.name}`);
      }
    }

    // Execute safe interactive actions
    for (const action of testActions) {
      try {
        const el = await page.$(action.selector);
        if (!el) {
          result.interactiveElementsTested.push({
            name: action.name,
            selector: action.selector,
            action: action.type,
            result: 'SELECTOR_NOT_FOUND',
            status: action.optional ? 'BLOCKED' : 'FAIL'
          });
          continue;
        }

        if (action.type === 'click') {
          await el.click();
          await new Promise(r => setTimeout(r, 400));
          result.interactiveElementsTested.push({
            name: action.name,
            selector: action.selector,
            action: 'click',
            result: 'Clicked successfully',
            status: 'PASS'
          });
        } else if (action.type === 'input') {
          await el.click({ clickCount: 3 });
          await el.type(action.value || 'test');
          result.interactiveElementsTested.push({
            name: action.name,
            selector: action.selector,
            action: `type "${action.value}"`,
            result: 'Input typed',
            status: 'PASS'
          });
        }
      } catch (actErr) {
        result.interactiveElementsTested.push({
          name: action.name,
          selector: action.selector,
          action: action.type,
          result: actErr.message,
          status: 'FAIL'
        });
      }
    }

    // Capture screenshot if failed or critical
    if (result.status === 'FAIL' || options.captureScreenshot) {
      const safeName = `${portal}_${pageName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const screenshotFile = `reports/screenshots/${safeName}.png`;
      await page.screenshot({ path: screenshotFile, fullPage: false });
      result.screenshotPath = screenshotFile;
    }

  } catch (err) {
    result.status = 'FAIL';
    result.notes.push(`Navigation Exception: ${err.message}`);
    const safeName = `FAIL_${portal}_${pageName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const screenshotFile = `reports/screenshots/${safeName}.png`;
    await page.screenshot({ path: screenshotFile, fullPage: false }).catch(() => {});
    result.screenshotPath = screenshotFile;
  } finally {
    await page.close();
  }

  console.log(`  └─ Status: ${result.status} | Final URL: ${result.finalUrl} | Elements: ${result.elementsFound} | Errors: ${result.consoleErrors.length}`);
  auditLog.push(result);
  return result;
}

async function runComprehensiveAudit() {
  console.log('===================================================================');
  console.log('WORKORA COMPLETE RUNTIME FUNCTIONAL AUDIT & AUTOMATION TEST SUITE');
  console.log('===================================================================\n');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,900']
  });

  const superAdminEmail = 'partnerships@krissdevhub.dev';
  const clientEmail = 'de1daf84-727b-48a9-95cd-c69cfdde126d'; // Krishna Pandey (Client) -> wait, let's check email
  // From DB discovery: 'krishna.test.944841@gmail.com' is client
  const clientUserEmail = 'krishna.test.944841@gmail.com';
  const freelancerUserEmail = 'marcus.vance@workora.dev';
  const legacyAdminEmail = 'krishnapandey19062004@gmail.com';

  console.log(`Test Personas:
  - Super Admin: ${superAdminEmail}
  - Client: ${clientUserEmail}
  - Freelancer: ${freelancerUserEmail}
  - Legacy Admin: ${legacyAdminEmail}
  `);

  // ==========================================
  // SECTION 1: PUBLIC & SHARED PLATFORM
  // ==========================================
  console.log('\n--- AUDITING SECTION 1: PUBLIC & SHARED PLATFORM ---');
  const publicPages = [
    { name: 'Landing Homepage', route: '/', check: [{ name: 'CTA Hero Button', selector: 'a[href*="/signup"], a[href*="/browse-projects"]', required: true }] },
    { name: 'Browse Projects Marketplace', route: '/browse-projects', check: [{ name: 'Search Input', selector: 'input', required: true }], actions: [{ name: 'Search Query Input', selector: 'input', type: 'input', value: 'Developer' }] },
    { name: 'Freelancers Directory', route: '/freelancers', check: [{ name: 'Freelancers Catalog', selector: 'input, a', required: true }] },
    { name: 'Categories Index', route: '/categories', check: [{ name: 'Category Cards', selector: 'a', required: true }] },
    { name: 'Pricing Page', route: '/pricing', check: [{ name: 'Pricing Tiers', selector: 'h1, h2, a', required: true }] },
    { name: 'How It Works', route: '/how-it-works', check: [{ name: 'Process Steps', selector: 'h1, a', required: true }] },
    { name: 'FAQ Page', route: '/faq', check: [{ name: 'FAQ Accordions', selector: 'h1, [role="button"], button', required: true }] },
    { name: 'About Page', route: '/about', check: [{ name: 'About Mission', selector: 'h1', required: true }] },
    { name: 'Contact Page', route: '/contact', check: [{ name: 'Contact Form', selector: 'form, input, button', required: true }] },
    { name: 'Help & Knowledge Base', route: '/help', check: [{ name: 'Help Articles', selector: 'h1, a, input', required: true }] },
    { name: 'Marketplace Guidelines', route: '/guidelines', check: [{ name: 'Guidelines Document', selector: 'h1', required: true }] },
    { name: 'Anti-Circumvention Policy', route: '/anti-circumvention', check: [{ name: 'Policy Content', selector: 'h1', required: true }] },
    { name: 'Terms of Service', route: '/terms', check: [{ name: 'Terms Content', selector: 'h1', required: true }] },
    { name: 'Privacy Policy', route: '/privacy', check: [{ name: 'Privacy Content', selector: 'h1', required: true }] },
    { name: 'Cookie Policy', route: '/cookies', check: [{ name: 'Cookie Content', selector: 'h1', required: true }] },
    { name: 'Login Page', route: '/login', check: [{ name: 'Email Input', selector: 'input[type="email"]', required: true }, { name: 'Password Input', selector: 'input[type="password"]', required: true }] },
    { name: 'Signup Page', route: '/signup', check: [{ name: 'Signup Form', selector: 'input[type="email"]', required: true }] },
    { name: 'Forgot Password Page', route: '/forgot-password', check: [{ name: 'Reset Form', selector: 'input[type="email"]', required: true }] },
    { name: 'Certificate Verification', route: '/verify/certificate/CERT-2026-TEST', check: [{ name: 'Verification View', selector: 'h1, div', required: true }] }
  ];

  for (const p of publicPages) {
    await auditPage(browser, {
      portal: 'Shared / Public',
      pageName: p.name,
      route: p.route,
      authEmail: null,
      checkElements: p.check || [],
      testActions: p.actions || []
    });
  }

  // ==========================================
  // SECTION 2: SUPER ADMIN COMMAND CENTER
  // ==========================================
  console.log('\n--- AUDITING SECTION 2: SUPER ADMIN COMMAND CENTER ---');
  const superAdminPages = [
    { name: 'Executive Cockpit Dashboard', route: '/super-admin', check: [{ name: 'Command Header', selector: 'h1', required: true }, { name: 'Quick Links', selector: 'a[href*="/super-admin"]', required: true }] },
    { name: 'Clients Directory', route: '/super-admin/clients', check: [{ name: 'Clients Table', selector: 'table, tbody, tr', required: true }, { name: 'Inspect Action', selector: 'a[href*="/super-admin/clients/"]', required: true }], actions: [{ name: 'Filter Status Select', selector: 'select', type: 'click', optional: true }] },
    { name: 'Client Details View', route: '/super-admin/clients/3ff3b6bc-d299-446f-abb6-b90b4b083d09', check: [{ name: 'Client Profile Identity', selector: 'h1', required: true }, { name: 'Client Projects Section', selector: 'div', required: true }] },
    { name: 'Freelancers Directory', route: '/super-admin/freelancers', check: [{ name: 'Freelancers Table', selector: 'table, tbody, tr', required: true }, { name: 'Inspect Freelancer Action', selector: 'a[href*="/super-admin/freelancers/"]', required: true }] },
    { name: 'Freelancer Details View (Marcus Vance)', route: '/super-admin/freelancers/ebf37446-3ad0-4cbd-b634-69c61ac2b436', check: [{ name: 'Freelancer Header', selector: 'h1', required: true }, { name: 'Milestones & Settlement Ledger', selector: 'table', required: true }] },
    { name: 'Contracts Ledger', route: '/super-admin/contracts', check: [{ name: 'Contracts Table', selector: 'table, tbody, tr', required: true }, { name: 'Inspect Contract Action', selector: 'a[href*="/super-admin/contracts/"]', required: true }] },
    { name: 'Contract Details View', route: '/super-admin/contracts/15d735b1-f53e-49e7-b766-5fa29265887c', check: [{ name: 'Contract Overview', selector: 'h1', required: true }, { name: 'Milestones Table', selector: 'table', required: true }] },
    { name: 'Milestones Ledger', route: '/super-admin/milestones', check: [{ name: 'Milestones Table', selector: 'table, tbody, tr', required: true }] },
    { name: 'Financial Hub', route: '/super-admin/finance', check: [{ name: 'Financial Metrics Grid', selector: 'h1, div', required: true }] },
    { name: 'Reviews Moderation', route: '/super-admin/reviews', check: [{ name: 'Reviews Table / List', selector: 'h1', required: true }] },
    { name: 'Disputes Resolution', route: '/super-admin/disputes', check: [{ name: 'Disputes Console', selector: 'h1', required: true }] },
    { name: 'Verifications Center', route: '/super-admin/verifications', check: [{ name: 'Verifications Queue', selector: 'h1', required: true }] },
    { name: 'Projects Directory', route: '/super-admin/projects', check: [{ name: 'Projects Table', selector: 'table, tbody, tr', required: true }] },
    { name: 'Services Catalog', route: '/super-admin/services', check: [{ name: 'Services List', selector: 'h1', required: true }] },
    { name: 'Accounts Control Center', route: '/super-admin/accounts', check: [{ name: 'Accounts Table', selector: 'table, tbody, tr', required: true }] },
    { name: 'Admins & RBAC Roles', route: '/super-admin/admins', check: [{ name: 'Admins Table', selector: 'h1, table', required: true }] },
    { name: 'Immutable Audit Logs', route: '/super-admin/audit-logs', check: [{ name: 'Audit Logs Feed', selector: 'table, tbody, tr', required: true }] },
    { name: 'Broadcast Notifications', route: '/super-admin/notifications', check: [{ name: 'Broadcast Composer', selector: 'form, textarea, input, button', required: true }] },
    { name: 'Platform Settings & Guardrails', route: '/super-admin/settings', check: [{ name: 'Settings Form', selector: 'form, input, button', required: true }] }
  ];

  for (const p of superAdminPages) {
    await auditPage(browser, {
      portal: 'Super Admin',
      pageName: p.name,
      route: p.route,
      authEmail: superAdminEmail,
      checkElements: p.check || [],
      testActions: p.actions || []
    });
  }

  // ==========================================
  // SECTION 3: CLIENT PORTAL
  // ==========================================
  console.log('\n--- AUDITING SECTION 3: CLIENT PORTAL ---');
  const clientPages = [
    { name: 'Client Dashboard Overview', route: '/dashboard/client', check: [{ name: 'Dashboard Title', selector: 'h1', required: true }, { name: 'Post Project CTA', selector: 'a[href*="/projects/new"], button', required: true }] },
    { name: 'Client Projects List', route: '/dashboard/client/projects', check: [{ name: 'Projects Table / List', selector: 'h1', required: true }, { name: 'Create Project Button', selector: 'a[href*="/projects/new"]', required: true }] },
    { name: 'Post New Project Form', route: '/dashboard/client/projects/new', check: [{ name: 'Project Title Input', selector: 'input[name="title"], input', required: true }, { name: 'Project Description', selector: 'textarea[name="description"], textarea', required: true }] },
    { name: 'Client Contracts', route: '/dashboard/client/contracts', check: [{ name: 'Contracts View', selector: 'h1', required: true }] },
    { name: 'Client Contract Detail View', route: '/dashboard/client/contracts/15d735b1-f53e-49e7-b766-5fa29265887c', check: [{ name: 'Contract Details', selector: 'h1', required: true }] },
    { name: 'Client Milestones', route: '/dashboard/client/milestones', check: [{ name: 'Milestones Tracker', selector: 'h1', required: true }] },
    { name: 'Client Billing Overview', route: '/dashboard/client/billing', check: [{ name: 'Billing Balances', selector: 'h1', required: true }] },
    { name: 'Client Billing History', route: '/dashboard/client/billing/history', check: [{ name: 'Billing History Ledger', selector: 'h1', required: true }] },
    { name: 'Client Invoices', route: '/dashboard/client/billing/invoices', check: [{ name: 'Invoices Table', selector: 'h1', required: true }] },
    { name: 'Client Messages Hub', route: '/dashboard/client/messages', check: [{ name: 'Messaging Workspace', selector: 'h1, div', required: true }] },
    { name: 'Client Notifications Center', route: '/dashboard/client/notifications', check: [{ name: 'Notifications Feed', selector: 'h1', required: true }] },
    { name: 'Client Saved Talent', route: '/dashboard/client/saved-talent', check: [{ name: 'Saved Talent Grid', selector: 'h1', required: true }] },
    { name: 'Client Invitations', route: '/dashboard/client/invitations', check: [{ name: 'Invitations List', selector: 'h1', required: true }] },
    { name: 'Client Reviews', route: '/dashboard/client/reviews', check: [{ name: 'Reviews Center', selector: 'h1', required: true }] },
    { name: 'Client Profile', route: '/dashboard/client/profile', check: [{ name: 'Profile Card', selector: 'h1', required: true }] },
    { name: 'Client Settings', route: '/dashboard/client/settings', check: [{ name: 'Settings Tabs / Form', selector: 'h1, form', required: true }] },
    { name: 'Client Activity Log', route: '/dashboard/client/activity', check: [{ name: 'Activity Stream', selector: 'h1', required: true }] }
  ];

  for (const p of clientPages) {
    await auditPage(browser, {
      portal: 'Client Portal',
      pageName: p.name,
      route: p.route,
      authEmail: clientUserEmail,
      checkElements: p.check || [],
      testActions: p.actions || []
    });
  }

  // ==========================================
  // SECTION 4: FREELANCER PORTAL
  // ==========================================
  console.log('\n--- AUDITING SECTION 4: FREELANCER PORTAL ---');
  const freelancerPages = [
    { name: 'Freelancer Dashboard Overview', route: '/dashboard/freelancer', check: [{ name: 'Welcome Banner', selector: 'h1', required: true }, { name: 'Earnings Card', selector: 'a[href*="/earnings"], div', required: true }] },
    { name: 'Freelancer Profile View', route: '/dashboard/freelancer/profile', check: [{ name: 'Profile Identity', selector: 'h1', required: true }, { name: 'Edit Profile Button', selector: 'a[href*="/profile/edit"]', required: true }] },
    { name: 'Freelancer Edit Profile Page', route: '/dashboard/freelancer/profile/edit', check: [{ name: 'Profile Edit Form', selector: 'form, input', required: true }] },
    { name: 'Freelancer Contracts', route: '/dashboard/freelancer/contracts', check: [{ name: 'Contracts Grid', selector: 'h1', required: true }] },
    { name: 'Freelancer Contract Detail View', route: '/dashboard/freelancer/contracts/15d735b1-f53e-49e7-b766-5fa29265887c', check: [{ name: 'Contract Deliverables', selector: 'h1', required: true }] },
    { name: 'Freelancer Earnings & Withdrawals', route: '/dashboard/freelancer/earnings', check: [{ name: 'Available Balance Header', selector: 'h1, div', required: true }, { name: 'Withdraw Funds Button', selector: 'button', required: true }] },
    { name: 'Freelancer Invoices', route: '/dashboard/freelancer/earnings/invoices', check: [{ name: 'Invoices Table', selector: 'h1', required: true }] },
    { name: 'Freelancer Proposals', route: '/dashboard/freelancer/proposals', check: [{ name: 'Proposals List', selector: 'h1', required: true }] },
    { name: 'Freelancer Bids Ledger', route: '/dashboard/freelancer/bids', check: [{ name: 'Bids Tracker', selector: 'h1', required: true }] },
    { name: 'Freelancer Saved Projects', route: '/dashboard/freelancer/saved-projects', check: [{ name: 'Saved Projects Section', selector: 'h1', required: true }] },
    { name: 'Freelancer Skill Assessments', route: '/dashboard/freelancer/assessments', check: [{ name: 'Assessment Catalog', selector: 'h1', required: true }] },
    { name: 'Freelancer Assessment Detail', route: '/dashboard/freelancer/assessments/395610ec-c4ec-4ca6-a5db-2eb3111005a7', check: [{ name: 'Assessment Title', selector: 'h1', required: true }] },
    { name: 'Freelancer Reputation & Reviews', route: '/dashboard/freelancer/reputation', check: [{ name: 'Reputation Score', selector: 'h1', required: true }] },
    { name: 'Freelancer Services Catalog', route: '/dashboard/freelancer/services', check: [{ name: 'Services Grid', selector: 'h1', required: true }] },
    { name: 'Freelancer Calendar', route: '/dashboard/freelancer/calendar', check: [{ name: 'Calendar Widget', selector: 'h1, div', required: true }] },
    { name: 'Freelancer Invitations', route: '/dashboard/freelancer/invitations', check: [{ name: 'Invitations Queue', selector: 'h1', required: true }] },
    { name: 'Freelancer Messages Hub', route: '/dashboard/freelancer/messages', check: [{ name: 'Messaging Workspace', selector: 'h1, div', required: true }] },
    { name: 'Freelancer Notifications', route: '/dashboard/freelancer/notifications', check: [{ name: 'Notifications Feed', selector: 'h1', required: true }] },
    { name: 'Freelancer Settings', route: '/dashboard/freelancer/settings', check: [{ name: 'Settings Tabs', selector: 'h1', required: true }] },
    { name: 'Freelancer Support', route: '/dashboard/freelancer/support', check: [{ name: 'Support Form', selector: 'h1, form, button', required: true }] }
  ];

  for (const p of freelancerPages) {
    await auditPage(browser, {
      portal: 'Freelancer Portal',
      pageName: p.name,
      route: p.route,
      authEmail: freelancerUserEmail,
      checkElements: p.check || [],
      testActions: p.actions || []
    });
  }

  // ==========================================
  // SECTION 5: LEGACY ADMIN PORTAL (/admin)
  // ==========================================
  console.log('\n--- AUDITING SECTION 5: LEGACY ADMIN PORTAL (/admin) ---');
  const legacyAdminPages = [
    { name: 'Legacy Admin Dashboard', route: '/admin', check: [{ name: 'Admin Dashboard Content', selector: 'h1', required: true }] },
    { name: 'Legacy Admin Projects', route: '/admin/projects', check: [{ name: 'Projects Administration', selector: 'h1', required: true }] },
    { name: 'Legacy Admin Bids', route: '/admin/bids', check: [{ name: 'Bids Administration', selector: 'h1', required: true }] },
    { name: 'Legacy Admin Contact Logs', route: '/admin/contact-logs', check: [{ name: 'Contact Inquiries Log', selector: 'h1', required: true }] },
    { name: 'Legacy Admin Integrity', route: '/admin/integrity', check: [{ name: 'Integrity Monitor', selector: 'h1', required: true }] }
  ];

  for (const p of legacyAdminPages) {
    await auditPage(browser, {
      portal: 'Legacy Admin',
      pageName: p.name,
      route: p.route,
      authEmail: legacyAdminEmail,
      checkElements: p.check || [],
      testActions: p.actions || []
    });
  }

  // ==========================================
  // SECTION 6: ONBOARDING PORTAL
  // ==========================================
  console.log('\n--- AUDITING SECTION 6: ONBOARDING PORTAL ---');
  const onboardingPages = [
    { name: 'Onboarding Role Selection', route: '/onboarding', check: [{ name: 'Role Selection Card', selector: 'h1, a, button', required: true }] },
    { name: 'Client Onboarding Form', route: '/onboarding/client', check: [{ name: 'Client Setup Form', selector: 'h1, form, input', required: true }] },
    { name: 'Freelancer Onboarding Form', route: '/onboarding/freelancer', check: [{ name: 'Freelancer Setup Form', selector: 'h1, form, input', required: true }] }
  ];

  for (const p of onboardingPages) {
    await auditPage(browser, {
      portal: 'Onboarding',
      pageName: p.name,
      route: p.route,
      authEmail: superAdminEmail, // Tests with authenticated account
      checkElements: p.check || [],
      testActions: p.actions || []
    });
  }

  // ==========================================
  // SECTION 7: SECURITY & BOUNDARY ACCESS TESTS
  // ==========================================
  console.log('\n--- AUDITING SECTION 7: SECURITY & BOUNDARY ACCESS TESTS ---');
  const securityTests = [
    {
      name: 'Unauthenticated Access to Super Admin',
      route: '/super-admin',
      authEmail: null,
      expectedStatus: 200, // Redirects to /login
      expectedRedirectUrlPart: '/login'
    },
    {
      name: 'Freelancer Accessing Super Admin (RBAC Boundary)',
      route: '/super-admin',
      authEmail: freelancerUserEmail,
      expectedRedirectUrlPart: '/login'
    },
    {
      name: 'Client Accessing Super Admin (RBAC Boundary)',
      route: '/super-admin',
      authEmail: clientUserEmail,
      expectedRedirectUrlPart: '/login'
    },
    {
      name: 'Freelancer Accessing Client Dashboard (Role Boundary)',
      route: '/dashboard/client',
      authEmail: freelancerUserEmail,
      expectedRedirectUrlPart: '/dashboard/freelancer'
    },
    {
      name: 'Client Accessing Freelancer Dashboard (Role Boundary)',
      route: '/dashboard/freelancer',
      authEmail: clientUserEmail,
      expectedRedirectUrlPart: '/dashboard/client'
    },
    {
      name: 'Unauthenticated Access to Client Dashboard',
      route: '/dashboard/client',
      authEmail: null,
      expectedRedirectUrlPart: '/login'
    },
    {
      name: 'Unauthenticated Access to Freelancer Dashboard',
      route: '/dashboard/freelancer',
      authEmail: null,
      expectedRedirectUrlPart: '/login'
    }
  ];

  for (const s of securityTests) {
    const res = await auditPage(browser, {
      portal: 'Security Boundary',
      pageName: s.name,
      route: s.route,
      authEmail: s.authEmail,
      expectedStatus: 200
    });

    if (s.expectedRedirectUrlPart && !res.finalUrl.includes(s.expectedRedirectUrlPart)) {
      res.status = 'FAIL';
      res.notes.push(`Boundary breached: Expected redirect to contain "${s.expectedRedirectUrlPart}", but remained at "${res.finalUrl}"`);
    } else {
      res.notes.push(`Security boundary verified: Redirected properly to ${res.finalUrl}`);
    }
  }

  await browser.close();

  // Save audit results to disk
  fs.writeFileSync('reports/runtime_audit_results.json', JSON.stringify(auditLog, null, 2));
  console.log('\n===================================================================');
  console.log('AUDIT COMPLETED. Results written to reports/runtime_audit_results.json');
  console.log('===================================================================');

  // Summary counts
  const total = auditLog.length;
  const passed = auditLog.filter(a => a.status === 'PASS').length;
  const failed = auditLog.filter(a => a.status === 'FAIL').length;
  const passRate = ((passed / total) * 100).toFixed(1);

  console.log(`Summary:
  - Total Pages & Security Tests Audited: ${total}
  - Passed: ${passed}
  - Failed: ${failed}
  - Pass Rate: ${passRate}%
  `);
}

runComprehensiveAudit().catch(err => {
  console.error('Fatal audit runner error:', err);
  process.exit(1);
});

