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

async function check() {
  const tables = [
    'wallets',
    'financial_accounts',
    'transactions',
    'ledger_entries',
    'commission_records',
    'withdrawal_requests',
    'bank_accounts',
    'freelancer_bank_accounts',
    'payment_orders',
    'payment_events',
    'disputes',
    'refund_records',
    'payout_records',
    'financial_audit_logs',
    'contracts',
    'milestones'
  ];

  console.log('Checking live Supabase database tables...');
  for (const t of tables) {
    const { count, error } = await admin.from(t).select('*', { count: 'exact', head: true });
    if (error) {
      console.log(`- ${t}: ❌ NOT FOUND (${error.code || error.message})`);
    } else {
      console.log(`- ${t}: ✅ EXISTS (rows: ${count})`);
    }
  }
}

check().catch(console.error);

