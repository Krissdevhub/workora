const fs = require('fs');
const path = require('path');

const routes = JSON.parse(fs.readFileSync('scripts/discovered_routes.json', 'utf8'));

const allElements = [];

function extractElementsFromFile(filePath, routeInfo) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');

  // Find all <Link ...>
  const linkRegex = /<Link\s+([^>]*?)>(.*?)<\/Link>/gs;
  let match;
  while ((match = linkRegex.exec(content)) !== null) {
    const attrs = match[1];
    const inner = match[2];
    
    // Extract href
    const hrefMatch = attrs.match(/href=(?:["']([^"']*)["']|{`([^`]*)`}|{([^}]*)})/);
    const href = hrefMatch ? (hrefMatch[1] || hrefMatch[2] || hrefMatch[3] || '') : '';
    
    // Extract visible text or icon
    const textClean = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const iconMatch = inner.match(/<([A-Z][a-zA-Z0-9]+)\s+className=[^>]*\/>/);
    const iconName = iconMatch ? iconMatch[1] : '';

    const label = textClean || (iconName ? `[${iconName} Icon]` : 'Link');

    allElements.push({
      portal: routeInfo.portal,
      route: routeInfo.routePath,
      file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
      elementName: label.slice(0, 80),
      elementType: 'Link',
      intendedFunction: `Navigate to ${href || 'dynamic target'}`,
      destination: href,
      handler: 'Next.js Link Navigation',
      apiOrAction: 'Client Navigation',
      databaseOp: 'None (Read on route)',
      permission: routeInfo.portal.includes('Admin') ? 'Admin' : routeInfo.portal.includes('Client') ? 'Client' : routeInfo.portal.includes('Freelancer') ? 'Freelancer' : 'Public',
    });
  }

  // Find all <button ...> or <Button ...>
  const buttonRegex = /<(?:button|Button)\s+([^>]*?)>(.*?)<\/(?:button|Button)>/gs;
  while ((match = buttonRegex.exec(content)) !== null) {
    const attrs = match[1];
    const inner = match[2];

    const onClickMatch = attrs.match(/onClick=(?:{([^}]+)}|"([^"]+)")/);
    const typeMatch = attrs.match(/type=["']([^"']+)["']/);
    const disabledMatch = attrs.includes('disabled');

    const textClean = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const iconMatch = inner.match(/<([A-Z][a-zA-Z0-9]+)\s+[^>]*\/>/);
    const iconName = iconMatch ? iconMatch[1] : '';

    const label = textClean || (iconName ? `[${iconName} Button]` : 'Button');
    const isSubmit = typeMatch && typeMatch[1] === 'submit';

    allElements.push({
      portal: routeInfo.portal,
      route: routeInfo.routePath,
      file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
      elementName: label.slice(0, 80),
      elementType: isSubmit ? 'Submit Button' : 'Button',
      intendedFunction: isSubmit ? 'Submit form action' : (onClickMatch ? `Trigger ${onClickMatch[1] || onClickMatch[2]}` : 'Trigger UI action'),
      destination: 'Same Page / Modal / Action',
      handler: onClickMatch ? (onClickMatch[1] || onClickMatch[2]).trim() : (isSubmit ? 'form.onSubmit' : 'onClick'),
      apiOrAction: isSubmit ? 'Server Action / API' : 'Client State / Action',
      databaseOp: isSubmit ? 'Insert / Update' : 'Varies',
      permission: routeInfo.portal.includes('Admin') ? 'Admin' : routeInfo.portal.includes('Client') ? 'Client' : routeInfo.portal.includes('Freelancer') ? 'Freelancer' : 'Public',
      disabled: disabledMatch
    });
  }

  // Find all <form ...>
  const formRegex = /<form\s+([^>]*?)>/gs;
  while ((match = formRegex.exec(content)) !== null) {
    const attrs = match[1];
    const actionMatch = attrs.match(/action=(?:{([^}]+)}|"([^"]+)")/);
    const onSubmitMatch = attrs.match(/onSubmit=(?:{([^}]+)}|"([^"]+)")/);

    allElements.push({
      portal: routeInfo.portal,
      route: routeInfo.routePath,
      file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
      elementName: 'Form Container',
      elementType: 'Form',
      intendedFunction: 'Submit form data',
      destination: 'Server / API Action',
      handler: onSubmitMatch ? onSubmitMatch[1] : (actionMatch ? actionMatch[1] : 'Native Form Submit'),
      apiOrAction: actionMatch ? actionMatch[1] : 'Server Action',
      databaseOp: 'Write / Mutation',
      permission: routeInfo.portal.includes('Admin') ? 'Admin' : routeInfo.portal.includes('Client') ? 'Client' : routeInfo.portal.includes('Freelancer') ? 'Freelancer' : 'Public',
    });
  }

  // Find TabsTrigger, DropdownMenuItem, DialogTrigger
  const specialRegex = /<(TabsTrigger|DropdownMenuItem|DialogTrigger|AlertDialogTrigger|SelectTrigger)\s+([^>]*?)>(.*?)<\/\1>/gs;
  while ((match = specialRegex.exec(content)) !== null) {
    const type = match[1];
    const attrs = match[2];
    const inner = match[3];

    const valueMatch = attrs.match(/value=["']([^"']+)["']/);
    const textClean = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    allElements.push({
      portal: routeInfo.portal,
      route: routeInfo.routePath,
      file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
      elementName: (textClean || valueMatch?.[1] || type).slice(0, 80),
      elementType: type,
      intendedFunction: `Activate ${type} (${valueMatch ? valueMatch[1] : textClean})`,
      destination: 'Same Page / Tab / Modal',
      handler: `UI Toggle (${type})`,
      apiOrAction: 'Client UI State',
      databaseOp: 'None',
      permission: routeInfo.portal.includes('Admin') ? 'Admin' : routeInfo.portal.includes('Client') ? 'Client' : routeInfo.portal.includes('Freelancer') ? 'Freelancer' : 'Public',
    });
  }
}

routes.forEach(route => {
  // Check page file
  extractElementsFromFile(route.file, route);

  // Check sibling files in the same directory (e.g. *ClientView.tsx, *Form.tsx, *Modal.tsx)
  const dir = path.dirname(route.file);
  const siblingFiles = fs.readdirSync(dir);
  siblingFiles.forEach(sf => {
    if (sf.endsWith('.tsx') && !sf.startsWith('page.') && !sf.startsWith('layout.')) {
      extractElementsFromFile(path.join(dir, sf), route);
    }
  });
});

// Add layouts extraction
const layouts = [
  { path: 'src/app/layout.tsx', portal: 'Shared / Global' },
  { path: 'src/components/Navbar.tsx', portal: 'Shared / Navigation' },
  { path: 'src/components/Footer.tsx', portal: 'Shared / Footer' },
  { path: 'src/app/admin/layout.tsx', portal: 'Legacy Admin Layout' },
  { path: 'src/app/dashboard/client/layout.tsx', portal: 'Client Portal Layout' },
  { path: 'src/app/dashboard/freelancer/layout.tsx', portal: 'Freelancer Portal Layout' },
  { path: 'src/app/super-admin/layout.tsx', portal: 'Super Admin Layout' },
  { path: 'src/components/SuperAdminSidebar.tsx', portal: 'Super Admin Sidebar' },
  { path: 'src/components/SuperAdminHeader.tsx', portal: 'Super Admin Header' },
  { path: 'src/app/onboarding/layout.tsx', portal: 'Onboarding Layout' }
];

layouts.forEach(l => {
  if (fs.existsSync(l.path)) {
    extractElementsFromFile(l.path, { portal: l.portal, routePath: `${l.portal} Component` });
  }
});

console.log(`Total interactive elements discovered (including Layouts & Shared): ${allElements.length}`);

// Group by portal
const portalCount = {};
allElements.forEach(e => {
  portalCount[e.portal] = (portalCount[e.portal] || 0) + 1;
});
console.table(portalCount);

fs.writeFileSync('scripts/discovered_elements.json', JSON.stringify(allElements, null, 2));
console.log('Saved to scripts/discovered_elements.json');
