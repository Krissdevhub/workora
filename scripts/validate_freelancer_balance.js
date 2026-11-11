const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = Object.fromEntries(
  envFile.split('\n').filter(l => l.includes('=')).map(l => {
    const i = l.indexOf('=');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
  })
);

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
  const { data: fl } = await admin
    .from('freelancer_profiles')
    .select('id, user_id, available_balance, total_earned')
    .eq('id', 'ebf37446-3ad0-4cbd-b634-69c61ac2b436')
    .single();
  console.log('--- Freelancer Profile ---');
  console.log(JSON.stringify(fl, null, 2));

  if (!fl) {
    const { data: flByEmail } = await admin
      .from('users')
      .select('id, email, freelancer_profiles(*)')
      .eq('email', 'marcus.vance@workora.dev')
      .single();
    console.log('--- Freelancer by email ---');
    console.log(JSON.stringify(flByEmail, null, 2));
    return;
  }

  const { data: contracts } = await admin
    .from('contracts')
    .select('id, title, total_amount, status')
    .eq('freelancer_id', fl.id);
  console.log('--- Contracts ---');
  console.log(JSON.stringify(contracts, null, 2));

  if (contracts && contracts.length > 0) {
    const { data: milestones } = await admin
      .from('milestones')
      .select('id, contract_id, amount, status, title')
      .eq('contract_id', contracts[0].id);
    console.log('--- Milestones ---');
    console.log(JSON.stringify(milestones, null, 2));
  }

  const { data: txs } = await admin
    .from('transactions')
    .select('id, type, amount, status, description, from_user_id, to_user_id')
    .or(`from_user_id.eq.${fl.user_id},to_user_id.eq.${fl.user_id}`);
  console.log('--- Transactions Related to Freelancer ---');
  console.log(JSON.stringify(txs, null, 2));

  const { data: wds } = await admin
    .from('withdrawal_requests')
    .select('id, amount, status, created_at')
    .eq('freelancer_id', fl.id);
  console.log('--- Withdrawal Requests ---');
  console.log(JSON.stringify(wds, null, 2));
}

check().catch(console.error);
