import fs from 'fs';

const defs = JSON.parse(fs.readFileSync('scripts/schema_definitions.json', 'utf8'));

// Check if openapi file has paths
// Let's re-fetch openapi or print the paths from the fetch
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

async function checkRpcs() {
  const url = `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/?apikey=${env.SUPABASE_SERVICE_ROLE_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  const paths = Object.keys(data.paths || {}).filter(p => p.startsWith('/rpc/'));
  console.log('Available RPC endpoints:', paths);
}

checkRpcs();

