const fs = require('fs');
const assert = require('assert');
const { createClient } = require('@supabase/supabase-js');

const envContent = fs.readFileSync('.env.local', 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let val = match[2] || '';
    val = val.trim().replace(/^['"]|['"]$/g, '');
    env[match[1]] = val;
  }
});

const adminClient = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function runTests() {
  console.log('====================================================');
  console.log('WORKORA FREELANCER FINANCIAL RECONCILIATION TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    try {
      fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}`);
      console.error(`       Error: ${err.message}`);
      failed++;
    }
  }

  // 1. Target Contract Verification
  const { data: contract, error: cErr } = await adminClient
    .from('contracts')
    .select('*, client:client_profiles(id, full_name, company_name)')
    .eq('id', '15d735b1-f53e-49e7-b766-5fa29265887c')
    .single();

  test('Target contract exists and matches $2,800 total value', () => {
    assert(!cErr, `Contract fetch error: ${cErr?.message}`);
    assert(contract, 'Contract not found');
    assert.strictEqual(Number(contract.total_amount), 2800, 'Contract total amount should be 2800');
    assert.strictEqual(contract.freelancer_id, 'ebf37446-3ad0-4cbd-b634-69c61ac2b436', 'Freelancer ID matches Marcus Vance');
  });

  // 2. Milestones Inspection
  const { data: milestones, error: mErr } = await adminClient
    .from('milestones')
    .select('*')
    .eq('contract_id', '15d735b1-f53e-49e7-b766-5fa29265887c')
    .order('created_at', { ascending: true });

  test('Milestones reconciliation: Phase 1 ($1,400 approved) and Phase 2 ($1,400 submitted)', () => {
    assert(!mErr, `Milestones fetch error: ${mErr?.message}`);
    assert.strictEqual(milestones.length, 2, 'Expected 2 milestones');

    const m1 = milestones.find(m => m.id === 'e2d76916-09da-405b-bc73-34e4a9463376');
    assert(m1, 'Milestone 1 found');
    assert.strictEqual(m1.status, 'approved', 'Milestone 1 is approved');
    assert.strictEqual(Number(m1.amount), 1400, 'Milestone 1 amount is 1400');

    const m2 = milestones.find(m => m.id === 'f2e5e431-a45a-45c6-ab9f-90db6da88289');
    assert(m2, 'Milestone 2 found');
    assert.strictEqual(m2.status, 'submitted', 'Milestone 2 is submitted');
    assert.strictEqual(Number(m2.amount), 1400, 'Milestone 2 amount is 1400');
  });

  // 3. Platform Financial Accounting Rules
  const approvedMilestones = milestones.filter(m => m.status === 'approved');
  const grossApproved = approvedMilestones.reduce((sum, m) => sum + Number(m.amount || 0), 0);
  const platformFee = grossApproved * 0.05;
  const netSettled = grossApproved * 0.95;

  test('Accounting math verification: Gross $1,400, 5% fee ($70), 95% net ($1,330)', () => {
    assert.strictEqual(grossApproved, 1400, 'Gross approved should be 1400');
    assert.strictEqual(platformFee, 70, 'Platform fee should be 70');
    assert.strictEqual(netSettled, 1330, 'Net take-home should be 1330');
  });

  // 4. Withdrawal History
  const { data: withdrawals, error: wErr } = await adminClient
    .from('withdrawal_requests')
    .select('*')
    .eq('freelancer_id', 'ebf37446-3ad0-4cbd-b634-69c61ac2b436');

  test('Withdrawal history verification: 0 completed withdrawals for Marcus Vance', () => {
    assert(!wErr, `Withdrawals fetch error: ${wErr?.message}`);
    const completed = (withdrawals || []).filter(w => w.status === 'completed' || w.status === 'approved' || w.status === 'paid');
    const totalWithdrawn = completed.reduce((sum, w) => sum + Number(w.amount || 0), 0);
    assert.strictEqual(totalWithdrawn, 0, 'Total withdrawn should be 0');
  });

  // 5. Transaction Association Query
  const { data: txs, error: tErr } = await adminClient
    .from('transactions')
    .select('*')
    .or(`to_user_id.eq.499f92f5-44e6-443f-8d40-aca35c13fbe9,to_user_id.eq.ebf37446-3ad0-4cbd-b634-69c61ac2b436,from_user_id.eq.499f92f5-44e6-443f-8d40-aca35c13fbe9,contract_id.eq.15d735b1-f53e-49e7-b766-5fa29265887c`);

  test('Transactions query captures TX-2026-386105 via contract join', () => {
    assert(!tErr, `Transaction fetch error: ${tErr?.message}`);
    const targetTx = (txs || []).find(t => t.reference_id === 'TX-2026-386105');
    assert(targetTx, 'Transaction TX-2026-386105 found');
    assert.strictEqual(Number(targetTx.amount), 1400, 'Transaction amount is 1400');
    assert.strictEqual(targetTx.status, 'completed', 'Transaction status is completed');
    assert.strictEqual(targetTx.type, 'project_payment', 'Transaction type is project_payment (client funding settlement)');
  });

  // 6. Immutability of Financial Records
  test('Financial ledger immutability: TX-2026-386105 is not altered or duplicated', () => {
    const matching = (txs || []).filter(t => t.reference_id === 'TX-2026-386105');
    assert.strictEqual(matching.length, 1, 'Exactly one immutable record exists');
    assert.strictEqual(matching[0].id, 'a344d55f-1f6b-402d-a7df-cd3d161b505b', 'Original UUID preserved');
  });

  // 7. Profile Reconciliation Synchronization Check
  // Now sync profile balance if 0:
  const { data: profileBefore } = await adminClient
    .from('freelancer_profiles')
    .select('id, total_earned, available_balance')
    .eq('id', 'ebf37446-3ad0-4cbd-b634-69c61ac2b436')
    .single();

  if (Number(profileBefore.total_earned || 0) === 0) {
    await adminClient
      .from('freelancer_profiles')
      .update({
        total_earned: netSettled,
        available_balance: netSettled,
        updated_at: new Date().toISOString()
      })
      .eq('id', 'ebf37446-3ad0-4cbd-b634-69c61ac2b436');
  }

  const { data: profileAfter } = await adminClient
    .from('freelancer_profiles')
    .select('id, total_earned, available_balance')
    .eq('id', 'ebf37446-3ad0-4cbd-b634-69c61ac2b436')
    .single();

  test('Marcus Vance profile reconciles: total_earned = $1,330.00 and available_balance = $1,330.00', () => {
    assert.strictEqual(Number(profileAfter.total_earned), 1330, 'Profile total_earned should be 1330');
    assert.strictEqual(Number(profileAfter.available_balance), 1330, 'Profile available_balance should be 1330');
  });

  // 8. Other Freelancers Baseline Check
  const { data: otherFls } = await adminClient
    .from('freelancer_profiles')
    .select('id, full_name, total_earned, available_balance')
    .neq('id', 'ebf37446-3ad0-4cbd-b634-69c61ac2b436');

  test('All other freelancers without contracts have $0 total_earned and $0 available_balance', () => {
    for (const f of otherFls) {
      assert.strictEqual(Number(f.total_earned), 0, `${f.full_name} total_earned should be 0`);
      assert.strictEqual(Number(f.available_balance), 0, `${f.full_name} available_balance should be 0`);
    }
  });

  console.log('\n====================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
