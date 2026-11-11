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

async function checkUsers() {
  const { data: users, error } = await admin
    .from('users')
    .select('id, email, role, profile_status, is_active, updated_at');
  if (error) {
    console.error('Error:', error);
    return;
  }
  console.log(`Total users in system: ${users.length}`);
  users.forEach(u => {
    console.log(`- ${u.email} | role: ${u.role} | status: ${u.profile_status} | active: ${u.is_active} | updated: ${u.updated_at}`);
  });
}

checkUsers().catch(console.error);

