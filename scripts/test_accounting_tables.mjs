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

async function testInsertWithdrawal() {
  // Check withdrawal_requests schema by attempting an insert or selecting
  const { data, error } = await supabase.from('withdrawal_requests').select('*').limit(1);
  console.log('withdrawal_requests select:', error ? error.message : 'OK, rows=' + data.length);
  
  const { data: comm, error: cErr } = await supabase.from('commission_records').select('*').limit(1);
  console.log('commission_records select:', cErr ? cErr.message : 'OK, rows=' + comm.length);

  const { data: ledg, error: lErr } = await supabase.from('ledger_entries').select('*').limit(1);
  console.log('ledger_entries select:', lErr ? lErr.message : 'OK, rows=' + ledg.length);
}

testInsertWithdrawal();

