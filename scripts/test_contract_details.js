/**
 * Verification Script for Workora Super Admin Contracts Ledger & Contract Details
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const urlMatch = envFile.match(/NEXT_PUBLIC_SUPABASE_URL=([^\r\n]+)/);
const keyMatch = envFile.match(/SUPABASE_SERVICE_ROLE_KEY=([^\r\n]+)/);

if (!urlMatch || !keyMatch) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(urlMatch[1], keyMatch[1]);

async function runTests() {
  console.log('========================================================');
  console.log('STARTING CONTRACTS LEDGER & DETAILS AUTOMATION TEST');
  console.log('========================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // 1. Query Contracts List with Client and Freelancer Joins
    console.log('[TEST 1] Testing Contracts List Query with Relational Joins');
    const { data: contracts, error: listErr } = await supabase
      .from('contracts')
      .select(`
        id,
        project_id,
        client_id,
        freelancer_id,
        title,
        project_type,
        total_amount,
        currency,
        platform_commission_amount,
        status,
        start_date,
        end_date,
        created_at,
        client:client_profiles(id, full_name, company_name),
        freelancer:freelancer_profiles(id, full_name)
      `)
      .order('created_at', { ascending: false });

    assert(!listErr && contracts && contracts.length > 0, `Contracts list fetched successfully (${contracts?.length || 0} found)`);

    const sampleContract = contracts?.[0];
    assert(sampleContract?.id && sampleContract?.title, `Contract has valid ID (${sampleContract?.id}) and Title`);
    assert(sampleContract?.client?.company_name || sampleContract?.client?.full_name, `Client joined properly: ${sampleContract?.client?.company_name}`);
    assert(sampleContract?.freelancer?.full_name, `Freelancer joined properly: ${sampleContract?.freelancer?.full_name}`);
    assert(Number(sampleContract?.total_amount) > 0, `Contract total amount is valid: $${sampleContract?.total_amount}`);
    assert(Number(sampleContract?.platform_commission_amount) >= 0, `Platform commission is valid: $${sampleContract?.platform_commission_amount}`);

    // 2. Query Complete Contract Details with Nested Users, Milestones, and Transactions
    console.log('\n[TEST 2] Testing Contract Details Relational Retrieval');
    const { data: contractDetail, error: detailErr } = await supabase
      .from('contracts')
      .select(`
        *,
        project:projects(id, title, status, description, budget_min, budget_max, currency),
        client:client_profiles(id, user_id, full_name, company_name, avatar_url, country, industry, is_verified, business_verification_status, user:users!client_profiles_user_id_fkey(email, profile_status)),
        freelancer:freelancer_profiles(id, user_id, full_name, avatar_url, country, professional_headline, hourly_rate, is_featured, identity_verification_status, user:users!freelancer_profiles_user_id_fkey(email, profile_status))
      `)
      .eq('id', sampleContract.id)
      .single();

    assert(!detailErr && contractDetail, `Contract details retrieved without error`);
    assert(contractDetail?.client?.user?.email, `Client email resolved via user join: ${contractDetail?.client?.user?.email}`);
    assert(contractDetail?.freelancer?.user?.email, `Freelancer email resolved via user join: ${contractDetail?.freelancer?.user?.email}`);
    assert(contractDetail?.project?.title, `Linked project resolved: "${contractDetail?.project?.title}"`);

    // 3. Query Milestones
    console.log('\n[TEST 3] Testing Milestone Escrow Records');
    const { data: milestones, error: mErr } = await supabase
      .from('milestones')
      .select('*')
      .eq('contract_id', sampleContract.id)
      .order('display_order', { ascending: true });

    assert(!mErr && milestones && milestones.length > 0, `Milestones retrieved (${milestones?.length || 0} milestones)`);
    const milestoneTotal = milestones.reduce((sum, m) => sum + Number(m.amount || 0), 0);
    assert(milestoneTotal === Number(contractDetail.total_amount), `Milestone amounts ($${milestoneTotal}) reconcile with contract total ($${contractDetail.total_amount})`);

    const approvedCount = milestones.filter(m => m.status === 'approved' || m.status === 'released').length;
    const submittedCount = milestones.filter(m => m.status === 'submitted' || m.status === 'funded').length;
    assert(approvedCount > 0, `Completed payout milestone detected (${approvedCount})`);
    assert(submittedCount > 0, `Active escrow in custody milestone detected (${submittedCount})`);

    // 4. Query Transactions
    console.log('\n[TEST 4] Testing Settled Transaction Ledger Records');
    const { data: transactions, error: txErr } = await supabase
      .from('transactions')
      .select('*')
      .eq('contract_id', sampleContract.id)
      .order('created_at', { ascending: false });

    assert(!txErr && transactions && transactions.length > 0, `Transactions retrieved (${transactions?.length || 0} transactions)`);
    assert(transactions[0]?.reference_id, `Transaction has valid reference ID: ${transactions[0]?.reference_id}`);
    assert(Number(transactions[0]?.amount) > 0, `Transaction amount is positive: $${transactions[0]?.amount}`);

    console.log('\n========================================================');
    console.log(`TEST SUITE RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================');

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Unhandled exception during test:', err);
    process.exit(1);
  }
}

runTests();

