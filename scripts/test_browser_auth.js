const fs = require('fs');
const puppeteer = require('puppeteer-core');
const { createClient } = require('@supabase/supabase-js');
const { createServerClient } = require('@supabase/ssr');

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = Object.fromEntries(
  envFile.split('\n').filter(l => l.includes('=')).map(l => {
    const idx = l.indexOf('=');
    return [l.substring(0, idx).trim(), l.substring(idx + 1).trim().replace(/^["']|["']$/g, '')];
  })
);

const adminClient = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY);
const anonClient = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function getSessionCookieForEmail(email) {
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

  return cookiesSet.map(c => ({
    name: c.name,
    value: c.value,
    domain: 'localhost',
    path: '/',
    httpOnly: false,
    secure: false,
    sameSite: 'Lax'
  }));
}

async function run() {
  console.log('Testing browser authentication for Super Admin...');
  const cookies = await getSessionCookieForEmail('partnerships@krissdevhub.dev');
  console.log('Obtained cookies count:', cookies.length);

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setCookie(...cookies);

  const consoleLogs = [];
  page.on('console', msg => consoleLogs.push(`[${msg.type()}] ${msg.text()}`));

  console.log('Navigating to http://localhost:3000/super-admin ...');
  const res = await page.goto('http://localhost:3000/super-admin', { waitUntil: 'networkidle2' });
  console.log('Response status:', res.status());
  console.log('Current URL:', page.url());
  const title = await page.title();
  console.log('Page title:', title);

  const heading = await page.$eval('h1', el => el.innerText).catch(() => 'No H1 found');
  console.log('H1 Heading on page:', heading);

  await browser.close();
}

run().catch(console.error);

