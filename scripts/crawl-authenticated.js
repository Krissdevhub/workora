// crawl-authenticated.js
const fs = require('fs');
const puppeteer = require('puppeteer-core');
const { createClient } = require('@supabase/supabase-js');
const { createServerClient } = require('@supabase/ssr');

const BASE = (process.env.BASE_URL || 'https://workora-two-steel.vercel.app').replace(/\/$/, '');
const HEADLESS = process.env.HEADLESS === 'true' ? 'new' : false;

function resolveExecutablePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome/Edge executable found. Set CHROME_PATH env var.');
}

function loadLocalEnv() {
  if (!fs.existsSync('.env.local')) return {};
  return Object.fromEntries(
    fs
      .readFileSync('.env.local', 'utf8')
      .split('\n')
      .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
      .map((l) => {
        const idx = l.indexOf('=');
        return [
          l.substring(0, idx).trim(),
          l.substring(idx + 1).trim().replace(/^["']|["']$/g, ''),
        ];
      })
  );
}

async function getSessionCookiesFromSupabase(email, baseUrl) {
  const envVars = loadLocalEnv();
  if (!envVars.NEXT_PUBLIC_SUPABASE_URL || !envVars.SUPABASE_SERVICE_ROLE_KEY || !envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error('Missing Supabase keys in .env.local and TEST_PASSWORD was not provided.');
  }

  const adminClient = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY);
  const anonClient = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  const linkRes = await adminClient.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });
  if (linkRes.error || !linkRes.data?.properties?.hashed_token) {
    throw new Error(`Failed to generate magic link for ${email}: ${linkRes.error?.message}`);
  }

  const verifyRes = await anonClient.auth.verifyOtp({
    token_hash: linkRes.data.properties.hashed_token,
    type: 'magiclink',
  });
  if (verifyRes.error || !verifyRes.data?.session) {
    throw new Error(`Failed to verify OTP for ${email}: ${verifyRes.error?.message}`);
  }

  const cookiesSet = [];
  const ssrClient = createServerClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return [];
      },
      setAll(cookies) {
        cookiesSet.push(...cookies);
      },
    },
  });

  await ssrClient.auth.setSession({
    access_token: verifyRes.data.session.access_token,
    refresh_token: verifyRes.data.session.refresh_token,
  });

  const parsedUrl = new URL(baseUrl);
  const isHttps = parsedUrl.protocol === 'https:';

  return cookiesSet.map((c) => ({
    name: c.name,
    value: c.value,
    domain: parsedUrl.hostname,
    path: '/',
    httpOnly: false,
    secure: isHttps,
    sameSite: 'Lax',
  }));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: resolveExecutablePath(),
    headless: HEADLESS,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 850 });

  const visited = new Set();
  const failed = [];
  const redirects = [];
  const consoleErrors = [];
  const httpErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({ url: page.url(), text: msg.text() });
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push({ url: page.url(), text: err.message });
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().startsWith(BASE)) {
      httpErrors.push({ status: res.status(), url: res.url() });
    }
  });

  try {
    const email = process.env.TEST_EMAIL || 'client_a_1793728461440@test-workora.com';
    const password = process.env.TEST_PASSWORD;

    console.log(`Target: ${BASE}`);

    if (password) {
      console.log(`1. Logging in via UI as ${email}...`);
      await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2', timeout: 25000 });
      await page.type('input[type="email"]', email);
      await page.type('input[type="password"]', password);
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 20000 }).catch(() => null),
        page.click('button[type="submit"]'),
      ]);
      if (page.url().includes('/login')) {
        throw new Error(`UI login stayed on ${page.url()} — check TEST_EMAIL / TEST_PASSWORD.`);
      }
      console.log(`✅ Logged in -> ${page.url()}`);
    } else {
      console.log(`1. Authenticating via Supabase SSR session cookies for ${email}...`);
      const cookies = await getSessionCookiesFromSupabase(email, BASE);
      await page.setCookie(...cookies);
      await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle2', timeout: 25000 });
      console.log(`✅ Session active -> ${page.url()}`);
    }

    async function crawl(url, depth = 0) {
      const cleanUrl = url.split('#')[0];
      if (depth > 2 || visited.has(cleanUrl) || !cleanUrl.startsWith(BASE)) return;
      visited.add(cleanUrl);

      try {
        const res = await page.goto(cleanUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
        const status = res ? res.status() : 0;
        const finalUrl = page.url();

        if (status >= 400) {
          failed.push({ url: cleanUrl, error: `HTTP ${status}` });
          console.log(`❌ [${depth}] ${cleanUrl} (HTTP ${status})`);
          return;
        }

        if (finalUrl !== cleanUrl && finalUrl.includes('/login')) {
          redirects.push({ from: cleanUrl, to: finalUrl });
          console.log(`🔒 [${depth}] ${cleanUrl} -> redirected to ${finalUrl}`);
          return;
        }

        console.log(`✔ [${depth}] ${cleanUrl} (${status}) -> ${finalUrl}`);

        const hrefs = await page.$$eval('a[href]', (anchors) =>
          anchors.map((a) => a.getAttribute('href')).filter(Boolean)
        );

        for (const href of hrefs.slice(0, 30)) {
          if (href.startsWith('/')) {
            await crawl(`${BASE}${href}`, depth + 1);
          }
        }
      } catch (e) {
        failed.push({ url: cleanUrl, error: e.message });
        console.log(`❌ ${cleanUrl} — ${e.message}`);
      }
    }

    const startUrls = [
      `${BASE}/`,
      `${BASE}/pricing`,
      `${BASE}/assessments`,
      `${BASE}/dashboard/client`,
      `${BASE}/dashboard/client/projects`,
      `${BASE}/dashboard/client/contracts`,
      `${BASE}/dashboard/client/billing`,
      `${BASE}/dashboard/freelancer`,
      `${BASE}/dashboard/freelancer/projects`,
      `${BASE}/dashboard/freelancer/contracts`,
      `${BASE}/dashboard/freelancer/earnings`,
      `${BASE}/super-admin`,
      `${BASE}/super-admin/finance`,
    ];

    for (const url of startUrls) {
      await crawl(url);
    }

    console.log('\n═══════════════════════════');
    console.log(`Visited: ${visited.size} pages`);
    console.log(`Auth Redirects: ${redirects.length}`);
    console.log(`Failed: ${failed.length}`);
    console.log(`HTTP >=400 Errors: ${httpErrors.length}`);
    console.log(`Console/Page Errors: ${consoleErrors.length}`);
    failed.forEach((f) => console.log(`❌ ${f.url} — ${f.error}`));
    redirects.forEach((r) => console.log(`🔒 ${r.from} -> ${r.to}`));
    httpErrors.slice(0, 20).forEach((h) => console.log(`⚠ HTTP ${h.status} ${h.url}`));
    consoleErrors.slice(0, 20).forEach((c) => console.log(`⚠ Console [${c.url}]: ${c.text}`));
  } finally {
    await browser.close();
  }
})();
