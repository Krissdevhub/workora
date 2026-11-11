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

async function run() {
  const linkRes = await adminClient.auth.admin.generateLink({
    type: 'magiclink',
    email: 'marcus.vance@workora.dev'
  });

  const verifyRes = await anonClient.auth.verifyOtp({
    token_hash: linkRes.data.properties.hashed_token,
    type: 'magiclink'
  });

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

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setCookie(...cookies);

  await page.goto('http://localhost:3000/dashboard/freelancer/earnings', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.body.innerText.includes('Loading verified ledger balances...'), { timeout: 15000 });
  const text = await page.evaluate(() => document.body.innerText);
  console.log('--- EARNINGS PAGE TEXT (FIRST 1000 CHARS) ---');
  console.log(text.slice(0, 1000));

  const buttons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).map(b => ({
      text: b.innerText.trim(),
      disabled: b.hasAttribute('disabled')
    }));
  });
  console.log('Buttons on earnings page:', buttons);

  await browser.close();
}

run().catch(console.error);
