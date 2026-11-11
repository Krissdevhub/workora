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

async function getOpenApi() {
  const url = `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/?apikey=${env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  const tables = Object.keys(data.definitions || {});
  console.log('Total tables in OpenAPI spec:', tables.length);
  console.log('Table names:', tables.sort().join(', '));
  
  // Save definitions
  fs.writeFileSync('scripts/schema_definitions.json', JSON.stringify(data.definitions, null, 2));
  console.log('Saved schema definitions to scripts/schema_definitions.json');
}

getOpenApi();

