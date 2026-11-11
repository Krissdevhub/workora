const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '..', 'src', 'app');

function getFiles(dir, matchRegex) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(fullPath, matchRegex));
    } else if (matchRegex.test(file)) {
      results.push(fullPath);
    }
  });
  return results;
}

const pageFiles = getFiles(appDir, /^page\.(tsx|jsx|js|ts)$/);

console.log(`Discovered ${pageFiles.length} page files.`);

const routes = [];

pageFiles.forEach(file => {
  const relative = path.relative(appDir, file);
  const dirName = path.dirname(relative);
  let routePath = '/' + dirName.replace(/\\/g, '/');
  if (routePath === '/.') routePath = '/';

  // Determine portal
  let portal = 'Shared / Public';
  if (routePath.startsWith('/dashboard/client')) portal = 'Client Portal';
  else if (routePath.startsWith('/dashboard/freelancer')) portal = 'Freelancer Portal';
  else if (routePath.startsWith('/super-admin')) portal = 'Super Admin';
  else if (routePath.startsWith('/admin')) portal = 'Legacy Admin';
  else if (routePath.startsWith('/dashboard')) portal = 'Shared Dashboard';
  else if (routePath.startsWith('/onboarding')) portal = 'Onboarding';

  routes.push({
    file,
    routePath,
    portal,
  });
});

routes.sort((a, b) => a.routePath.localeCompare(b.routePath));

console.log('Routes summary by portal:');
const byPortal = {};
routes.forEach(r => {
  byPortal[r.portal] = (byPortal[r.portal] || 0) + 1;
});
console.table(byPortal);

fs.writeFileSync('scripts/discovered_routes.json', JSON.stringify(routes, null, 2));
console.log('Saved to scripts/discovered_routes.json');

