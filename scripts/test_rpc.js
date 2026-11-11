const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const envVars = Object.fromEntries(env.split('\n').filter(l => l.includes('=')).map(l => {
  const idx = l.indexOf('=');
  const k = l.substring(0, idx).trim();
  const v = l.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
  return [k, v];
}));
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY);

async function checkAdmins() {
  const { data: projects } = await supabase.from('projects').select('id, title, client_id, status').limit(5);
  console.log('Projects in DB:', projects);
  const { data: proposals } = await supabase.from('proposals').select('id, project_id, freelancer_id, status').limit(5);
  console.log('Proposals in DB:', proposals);
}
checkAdmins();
