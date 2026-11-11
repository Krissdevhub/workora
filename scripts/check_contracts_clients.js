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

async function check() {
  const { data: clients } = await admin.from('client_profiles').select('id, user_id, full_name, company_name');
  console.log('Client profiles:', clients);

  const { data: users } = await admin.from('users').select('id, email, role');
  const userMap = Object.fromEntries(users.map(u => [u.id, u.email]));
  console.log('Client profiles with email:');
  clients.forEach(c => {
    console.log(`- client_profile ${c.id} | email: ${userMap[c.user_id]} | name: ${c.full_name}`);
  });

  const { data: contracts } = await admin.from('contracts').select('id, title, client_id, freelancer_id, status').limit(5);
  console.log('Contracts:');
  contracts.forEach(cnt => {
    console.log(`- contract ${cnt.id} | title: ${cnt.title} | client_id: ${cnt.client_id} | status: ${cnt.status}`);
  });
}

check().catch(console.error);

