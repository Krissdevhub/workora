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

async function inspectCols() {
  const { data: att, error: attErr } = await supabase.from('assessment_attempts').select('*').limit(1);
  console.log('assessment_attempts row sample:', att, attErr);
  const { data: ans, error: ansErr } = await supabase.from('assessment_answers').select('*').limit(1);
  console.log('assessment_answers row sample:', ans, ansErr);
}
inspectCols();

