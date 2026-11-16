const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter(l => l.includes('='))
    .map(l => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
    })
);

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function inspectColumns() {
  const tables = ['wallets', 'financial_accounts', 'payment_orders', 'payment_events', 'bank_accounts', 'payout_records', 'refund_records', 'financial_audit_logs', 'transactions', 'ledger_entries'];
  for (const t of tables) {
    const { data, error } = await admin.from(t).select('*').limit(1);
    if (error) {
      console.log(`Table ${t}: Error (${error.message})`);
    } else {
      console.log(`Table ${t}: Columns:`, data.length > 0 ? Object.keys(data[0]) : '(empty table, querying single row schema)');
      // If empty, try inserting a test rollback or query pg columns if rpc available
    }
  }
}

inspectColumns().catch(console.error);

