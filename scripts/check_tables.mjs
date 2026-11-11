import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envContent = fs.readFileSync('.env.local', 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const idx = line.indexOf('=');
  if (idx > 0) {
    const k = line.slice(0, idx).trim();
    const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    env[k] = v;
  }
});

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function checkTables() {
  const tables = [
    'profiles', 'freelancer_profiles', 'client_profiles', 'freelancer_skills',
    'freelancer_experiences', 'freelancer_education', 'freelancer_portfolio',
    'projects', 'proposals', 'contracts', 'milestones', 'disputes',
    'transactions', 'certificates', 'assessment_attempts', 'notifications',
    'saved_projects', 'messages', 'conversations', 'reviews',
    'freelancer_services', 'service_packages', 'service_orders',
    'time_logs', 'support_tickets', 'user_reports', 'user_blocks',
    'identity_verifications', 'invoices', 'proposal_templates',
    'recently_viewed_projects', 'project_alerts'
  ];
  
  console.log('Checking tables in Supabase...');
  for (const t of tables) {
    const res = await supabase.from(t).select('id', { head: true, count: 'exact' });
    if (res.error) {
      console.log(`[MISSING] ${t}: ${res.error.message}`);
    } else {
      console.log(`[EXISTS]  ${t}`);
    }
  }
}

checkTables();

