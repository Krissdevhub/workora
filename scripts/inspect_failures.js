const fs = require('fs');
const results = JSON.parse(fs.readFileSync('reports/runtime_audit_results.json', 'utf8'));

const failed = results.filter(r => r.status === 'FAIL');
console.log(`=== INSPECTING ${failed.length} FAILED AUDIT RUNS ===\n`);

failed.forEach((f, idx) => {
  console.log(`[${idx + 1}] Portal: ${f.portal} | Page: ${f.pageName} | Route: ${f.route}`);
  console.log(`    Auth: ${f.authEmail}`);
  console.log(`    Final URL: ${f.finalUrl}`);
  console.log(`    HTTP Status: ${f.httpStatus}`);
  console.log(`    Notes: ${JSON.stringify(f.notes)}`);
  console.log(`    Console Errors (${f.consoleErrors.length}):`, f.consoleErrors.slice(0, 3));
  console.log(`    Network Failures (${f.networkFailures.length}):`, f.networkFailures.slice(0, 3));
  console.log(`    Screenshot: ${f.screenshotPath}`);
  console.log('');
});

