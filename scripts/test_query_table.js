const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter(l => l.includes('='))
    .map(l => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
    })
);

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function test() {
  const res = await admin.from('wallets').select('*').limit(1);
  console.log('Result for wallets:');
  console.log(res);

  const res2 = await admin.from('transactions').select('*').limit(1);
  console.log('Result for transactions:');
  console.log(res2);
}

test().catch(console.error);

