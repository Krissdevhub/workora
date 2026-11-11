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
const toastUsages = [];

files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((l, idx) => {
    if (l.includes('toast.') || l.includes('toast(')) {
      toastUsages.push({ file: f, line: idx + 1, code: l.trim() });
    }
  });
});

console.log('Total toast usages found:', toastUsages.length);
fs.writeFileSync('reports/all_toasts.json', JSON.stringify(toastUsages, null, 2));
toastUsages.forEach(t => console.log(`${t.file}:${t.line} -> ${t.code.slice(0, 90)}`));

