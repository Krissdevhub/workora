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

async function checkAnswerConstraints() {
  const { data: schema } = JSON.parse(fs.readFileSync('scripts/schema_definitions.json', 'utf8'));
  console.log('assessment_answers in schema:', schema?.['assessment_answers']);
}
checkAnswerConstraints();

