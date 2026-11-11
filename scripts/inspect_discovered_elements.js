const fs = require('fs');

const elements = JSON.parse(fs.readFileSync('scripts/discovered_elements.json', 'utf8'));
console.log('Total discovered elements:', elements.length);

console.log('Sample element 0:', JSON.stringify(elements[0], null, 2));

// Find specific files in discovered_elements.json
const targets = [
  'ClientSettingsForm.tsx',
  'ContractDetailView.tsx',
  'ClientReviewsView.tsx',
  'FreelancerInvoicesView.tsx',
  'InvoicesView.tsx',
  'CalendarView.tsx',
  'MessagingWorkspace.tsx'
];

targets.forEach(t => {
  console.log(`\n=== TARGET: ${t} ===`);
  elements.forEach((el, idx) => {
    if (el.file && el.file.includes(t)) {
      const elmId = `ELM-${String(idx + 1).padStart(3, '0')}`;
      console.log(`Index: ${idx} | ID: ${elmId} | Type: ${el.elementType} | Handler: ${el.handler} | Element: ${el.elementName?.slice(0, 40)} | Route: ${el.route}`);
    }
  });
});

