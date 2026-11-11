const fs = require('fs');

const results = JSON.parse(fs.readFileSync('reports/interactive_test_results.json', 'utf8'));
const failed = JSON.parse(fs.readFileSync('reports/failed_interactions.json', 'utf8'));
const blocked = JSON.parse(fs.readFileSync('reports/blocked_interactions.json', 'utf8'));
const security = JSON.parse(fs.readFileSync('reports/security_retest_results.json', 'utf8'));
const financial = JSON.parse(fs.readFileSync('reports/financial_audit_retest.json', 'utf8'));

console.log('=== PHASE 2 INTERACTIVE TESTING SUMMARY ===');
console.log('Total Interactive Elements Tested:', results.length);
console.log('Passed:', results.filter(r => r.status === 'PASS').length);
console.log('Failed:', failed.length);
console.log('Blocked:', blocked.length);
console.log('\n=== SECURITY RETEST RESULTS (6 Scenarios) ===');
security.forEach(s => {
  console.log(`- [${s.scenarioId}] ${s.name}: ${s.status} (${s.finalDestination})`);
});

console.log('\n=== FINANCIAL INTEGRITY RETEST ===');
console.log(financial);

// Check if any element failed
if (failed.length > 0) {
  console.log('\nFailed elements sample:');
  console.log(failed.slice(0, 5));
}

