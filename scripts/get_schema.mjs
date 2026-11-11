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

async function inspectSchema() {
  const tables = [
    'freelancer_services', 'service_packages', 'service_orders',
    'time_logs', 'support_tickets', 'user_reports', 'user_blocks',
    'identity_verifications', 'invoices', 'proposal_templates',
    'recently_viewed_projects', 'project_alerts', 'reviews'
  ];

  for (const table of tables) {
    // Attempt an empty insert with an invalid property to get column hints from postgres error, or select
    const { data, error } = await supabase.from(table).insert({ __fake_column__: 1 }).select();
    console.log(`--- ${table} ---`);
    if (error) {
      console.log('Error hint:', error.message, error.details, error.hint);
    }
  }
}

inspectSchema();

