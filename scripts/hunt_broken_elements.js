const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      if (!file.includes('node_modules') && !file.includes('.next') && !file.includes('.git')) {
        results = results.concat(walk(file));
      }
    } else if (file.endsWith('.tsx') || file.endsWith('.jsx')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk('./src');
console.log('Total TSX files scanned:', files.length);

const issues = [];

files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((l, idx) => {
    // Check for empty handlers
    if (/onClick\s*=\s*\{\s*\(\s*\)\s*=>\s*\{\s*\}\s*\}/.test(l)) {
      issues.push({ file: f, line: idx + 1, type: 'EMPTY_ONCLICK', code: l.trim() });
    }
    // Check for toast placeholders
    if (/toast\.(info|success|error|warning)\s*\(\s*['"][^'"]*(coming soon|not implemented|placeholder|stub|soon)[^'"]*['"]/i.test(l)) {
      issues.push({ file: f, line: idx + 1, type: 'TOAST_STUB', code: l.trim() });
    }
    // Check for alert()
    if (/alert\s*\(/.test(l)) {
      issues.push({ file: f, line: idx + 1, type: 'ALERT_CALL', code: l.trim() });
    }
    // Check for console.log as handler
    if (/onClick\s*=\s*\{\s*\(\s*\)\s*=>\s*console\.log/.test(l)) {
      issues.push({ file: f, line: idx + 1, type: 'CONSOLE_LOG_HANDLER', code: l.trim() });
    }
    // Check for href='#'
    if (/href\s*=\s*['"]#['"]/.test(l)) {
      issues.push({ file: f, line: idx + 1, type: 'DEAD_HREF_HASH', code: l.trim() });
    }
  });
});

console.log('Total issues found:', issues.length);
fs.writeFileSync('reports/scanned_codebase_issues.json', JSON.stringify(issues, null, 2));
console.log('Saved to reports/scanned_codebase_issues.json');
issues.forEach(i => console.log(`[${i.type}] ${i.file}:${i.line} -> ${i.code.slice(0, 80)}`));

