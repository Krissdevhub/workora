const fs = require('fs');

const disc = JSON.parse(fs.readFileSync('scripts/discovered_routes.json', 'utf8'));
const runtimeCode = fs.readFileSync('scripts/runtime_full_audit.js', 'utf8');

const routeRegex = /route:\s*['"]([^'"]+)['"]/g;
let match;
const runtimeRoutes = [];
while ((match = routeRegex.exec(runtimeCode)) !== null) {
  runtimeRoutes.push(match[1]);
}

function normalize(p) {
  let r = p.replace(/\/\([^)]+\)/g, '');
  if (!r) r = '/';
  return r;
}

const discFiles = disc.map(d => ({
  file: d.file,
  routePath: d.routePath,
  norm: normalize(d.routePath),
  portal: d.portal
}));

const missingFromRuntime = [];
discFiles.forEach(df => {
  const reg = new RegExp('^' + df.norm.replace(/\[\w+\]/g, '[^/]+') + '$');
  const found = runtimeRoutes.find(rr => rr === df.norm || reg.test(rr));
  if (!found) {
    missingFromRuntime.push(df);
  }
});

console.log('Total AST Discovered:', discFiles.length);
console.log('Covered in runtime:', discFiles.length - missingFromRuntime.length);
console.log('Missing from runtime count:', missingFromRuntime.length);
console.log('Missing items:');
missingFromRuntime.forEach(m => console.log(' - ' + m.routePath + ' (' + m.portal + ') -> ' + m.norm));

