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

async function inspectAllExisting() {
  const tables = [
    'profiles', 'freelancer_profiles', 'client_profiles', 'freelancer_skills',
    'freelancer_experiences', 'freelancer_education', 'freelancer_portfolio',
    'projects', 'proposals', 'contracts', 'milestones', 'disputes',
    'transactions', 'certificates', 'assessment_attempts', 'notifications',
    'saved_projects', 'messages', 'conversations', 'reviews',
    'support_tickets'
  ];

  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('*').limit(1);
    if (error) {
      console.log(`[TABLE: ${table}] Error:`, error.message);
    } else if (data && data.length > 0) {
      console.log(`[TABLE: ${table}] Columns (from row):`, Object.keys(data[0]).join(', '));
    } else {
      // Row is empty, let's trigger an error with bad column to see columns or insert dummy
      const test = await supabase.from(table).insert({ '__non_existent_column__': true }).select();
      console.log(`[TABLE: ${table}] Empty table. Details:`, test.error?.message);
    }
  }
}

inspectAllExisting();

