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

async function inspectMore() {
  const tables = [
    'work_experience', 'education', 'portfolios', 'users', 'skills', 'categories',
    'reviews', 'support_tickets', 'saved_projects', 'certificates', 'assessment_attempts', 'disputes'
  ];

  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('*').limit(1);
    if (error) {
      console.log(`[TABLE: ${table}] Error:`, error.message);
    } else if (data && data.length > 0) {
      console.log(`[TABLE: ${table}] Columns:`, Object.keys(data[0]).join(', '));
    } else {
      const test = await supabase.from(table).insert({ '__non_existent_column__': true }).select();
      console.log(`[TABLE: ${table}] Empty. Error:`, test.error?.message);
    }
  }
}

inspectMore();

