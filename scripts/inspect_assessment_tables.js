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

async function inspectSchema() {
  const { data: cols, error } = await supabase
    .from('certificates')
    .select('*')
    .limit(0);
  console.log('certificates error?', error);

  // We can query postgres rpc or schema
  const { data: q1 } = await supabase.rpc('pg_tables', {});
  console.log('rpc pg_tables:', q1);
}
inspectSchema();
