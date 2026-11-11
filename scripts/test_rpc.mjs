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

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function testRpc() {
  const rpcs = ['exec_sql', 'execute_sql', 'run_sql', 'exec', 'query'];
  for (const r of rpcs) {
    const res = await supabase.rpc(r, { query: 'SELECT 1;' });
    console.log(`RPC ${r}:`, res.error ? res.error.message : 'SUCCESS!');
  }
}

testRpc();

