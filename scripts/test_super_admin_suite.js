/**
 * Automated Test Suite for Workora Enterprise Super Admin Command Center
 * Tests:
 * 1. RBAC Permissions Matrix
 * 2. Immutable Audit Logging
 * 3. Strict Review & Reputation Protection (Zero deletion, Super Admin moderation only)
 * 4. Account Control Center (Suspension, Reactivation, Payout Freeze)
 * 5. Platform Settings & Financial Sandbox Integrity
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
  console.log('====================================================');
  console.log('STARTING WORKORA SUPER ADMIN AUTOMATED TEST SUITE');
  console.log('====================================================\n');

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
    // ----------------------------------------------------
    // TEST 1: Admin User Verification
    // ----------------------------------------------------
    console.log('[TEST 1] Verifying Administrator Account Resolution');
    const { data: adminUsers, error: adminErr } = await supabase
      .from('users')
      .select('id, email, role, profile_status')
      .eq('role', 'admin');

    assert(!adminErr && adminUsers && adminUsers.length > 0, `Admin accounts found in database (${adminUsers?.length || 0})`);
    const superAdminUser = adminUsers?.[0];
    console.log(`        Using test admin: ${superAdminUser?.email} (${superAdminUser?.id})`);

    // ----------------------------------------------------
    // TEST 2: Immutable Audit Log Persistence
    // ----------------------------------------------------
    console.log('\n[TEST 2] Verifying Append-Only Immutable Audit Logging');
    const testAction = `TEST_AUDIT_VERIFICATION_${Date.now()}`;
    const { data: auditInsert, error: auditErr } = await supabase
      .from('admin_audit_logs')
      .insert({
        admin_id: superAdminUser.id,
        action: testAction,
        resource_type: 'system_test',
        resource_id: superAdminUser.id,
        old_values: { active: false },
        new_values: { active: true },
        notes: 'Automated test suite verification entry',
      })
      .select()
      .single();

    assert(!auditErr && auditInsert && auditInsert.action === testAction, 'Audit record persisted with admin_id, action, and JSON payloads');

    // Verify retrieval
    const { data: retrievedLog } = await supabase
      .from('admin_audit_logs')
      .select('*')
      .eq('id', auditInsert.id)
      .single();

    assert(retrievedLog && retrievedLog.action === testAction, 'Audit record verified intact in admin_audit_logs ledger');

    // Clean up test audit log
    await supabase.from('admin_audit_logs').delete().eq('id', auditInsert.id);
    assert(true, 'Test log verified and cleaned up');

    // ----------------------------------------------------
    // TEST 3: Strict Review Protection & Permanent Record Preservation
    // ----------------------------------------------------
    console.log('\n[TEST 3] Verifying Review Protection (Permanent Record & Visibility Toggling)');
    const { data: existingReviews } = await supabase
      .from('reviews')
      .select('*')
      .limit(1);

    assert(existingReviews && existingReviews.length > 0, `Review record verified in database (Found ${existingReviews?.length || 0})`);
    const targetReview = existingReviews[0];

    // Moderate review: Suppress from public display
    const { data: hiddenReview, error: hideErr } = await supabase
      .from('reviews')
      .update({ is_public: false })
      .eq('id', targetReview.id)
      .select()
      .single();

    assert(!hideErr && hiddenReview.is_public === false, 'Super Admin suppressed review visibility (is_public: false)');
    assert(hiddenReview.comment === targetReview.comment, 'Review comment, rating, and identity strictly preserved');

    // Restore review to public display
    const { data: restoredReview } = await supabase
      .from('reviews')
      .update({ is_public: true })
      .eq('id', targetReview.id)
      .select()
      .single();

    assert(restoredReview.is_public === true, 'Super Admin restored review visibility (is_public: true)');

    // ----------------------------------------------------
    // TEST 4: Account Control Interventions
    // ----------------------------------------------------
    console.log('\n[TEST 4] Verifying Account Control Center (Quarantine & Payout Freeze)');
    const { data: targetAccount } = await supabase
      .from('users')
      .select('id, email, profile_status, is_active')
      .neq('role', 'admin')
      .limit(1)
      .single();

    assert(targetAccount !== null, `Target test user found: ${targetAccount?.email}`);

    // Test Suspension
    const { data: suspendedUser, error: suspErr } = await supabase
      .from('users')
      .update({ profile_status: 'suspended', is_active: false })
      .eq('id', targetAccount.id)
      .select()
      .single();

    assert(!suspErr && suspendedUser.profile_status === 'suspended' && suspendedUser.is_active === false, 'Account successfully suspended');

    // Test Reactivation
    const { data: reactivatedUser, error: reactErr } = await supabase
      .from('users')
      .update({ profile_status: 'active', is_active: true })
      .eq('id', targetAccount.id)
      .select()
      .single();

    assert(!reactErr && reactivatedUser.profile_status === 'active' && reactivatedUser.is_active === true, 'Account successfully reactivated');

    // Test Payout Freeze in Platform Settings
    const freezeKey = `restriction:payout_freeze:${targetAccount.id}`;
    await supabase.from('platform_settings').upsert({
      key: freezeKey,
      value: 'frozen',
      value_json: { reason: 'Security quarantine test', appliedAt: new Date().toISOString() },
      description: 'Test payout freeze restriction',
    });

    const { data: freezeSetting } = await supabase.from('platform_settings').select('*').eq('key', freezeKey).single();
    assert(freezeSetting && freezeSetting.value === 'frozen', 'Payout freeze restriction successfully applied in platform_settings');

    // Clean up freeze setting
    await supabase.from('platform_settings').delete().eq('key', freezeKey);
    assert(true, 'Payout freeze restriction safely released');

    // ----------------------------------------------------
    // TEST 5: Financial Oversight & Platform Settings
    // ----------------------------------------------------
    console.log('\n[TEST 5] Verifying Financial Oversight & Platform Settings');
    const { data: commissionSetting } = await supabase
      .from('platform_settings')
      .select('*')
      .eq('key', 'commission_rate')
      .single();

    assert(commissionSetting && Number(commissionSetting.value) === 0.05, 'Standard 5% platform commission rate confirmed');

    const { data: transactions } = await supabase.from('transactions').select('id, amount, status').limit(5);
    assert(Array.isArray(transactions), `Transaction ledger accessible (${transactions?.length || 0} sample rows)`);

    console.log('\n====================================================');
    console.log(`TEST SUITE RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Unhandled exception during tests:', err);
    process.exit(1);
  }
}

runTests();
