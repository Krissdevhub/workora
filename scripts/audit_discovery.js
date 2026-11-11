const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const envContent = fs.readFileSync('.env.local', 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let val = match[2] || '';
    val = val.trim().replace(/^['"]|['"]$/g, '');
    env[match[1]] = val;
  }
});

const adminClient = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function discover() {
  console.log('--- USER ACCOUNTS ---');
  const { data: users, error: uErr } = await adminClient.from('users').select('id, email, role, profile_status, is_active, created_at');
  if (uErr) console.error('Error fetching users:', uErr);
  else console.table(users);

  console.log('--- CLIENT PROFILES ---');
  const { data: clients } = await adminClient.from('client_profiles').select('id, user_id, full_name, company_name');
  console.table(clients);

  console.log('--- FREELANCER PROFILES ---');
  const { data: freelancers } = await adminClient.from('freelancer_profiles').select('id, user_id, full_name, hourly_rate');
  console.table(freelancers);

  console.log('--- ADMIN ROLES / ASSIGNMENTS ---');
  const { data: adminRoles } = await adminClient.from('admin_user_roles').select('*').catch(() => ({ data: null }));
  if (adminRoles) console.table(adminRoles);
  else {
    const { data: adminUsers } = await adminClient.from('admin_users').select('*').catch(() => ({ data: null }));
    if (adminUsers) console.table(adminUsers);
  }

  console.log('--- AUTH USERS ---');
  const { data: authUsers } = await adminClient.auth.admin.listUsers();
  console.log('Auth users count:', authUsers?.users?.length);
  if (authUsers?.users) {
    authUsers.users.forEach(u => {
      console.log(`- ${u.email} (id: ${u.id}, confirmed: ${!!u.email_confirmed_at})`);
    });
  }
}

discover().catch(console.error);

