const fs = require('fs');

const elements = JSON.parse(fs.readFileSync('scripts/discovered_elements.json', 'utf8'));

// The 6 repaired components:
// 1. Client Settings Deactivation Button (ClientSettingsForm.tsx)
// 2. Review Modal validation in ContractDetailView.tsx
// 3. Review Modal validation in ClientReviewsView.tsx
// 4. Freelancer Invoices export / print in FreelancerInvoicesView.tsx
// 5. Client Invoices export / print in InvoicesView.tsx
// 6. Freelancer Calendar export / view in CalendarView.tsx

const matched = [];

elements.forEach((el, idx) => {
  const id = 'ELM-' + String(idx + 1).padStart(3, '0');
  
  if (el.file && el.file.includes('ClientSettingsForm.tsx')) {
    if (el.elementName && (el.elementName.includes('alert') || el.elementName.includes('deactivate') || el.elementName.includes('Deactivate'))) {
      matched.push({ repairNum: 1, id, index: idx, el });
    }
  }
  if (el.file && el.file.includes('ContractDetailView.tsx')) {
    if (el.elementName && (el.elementName.includes('SubmittingReview') || el.elementName.includes('isSubmittingReview') || el.handler === 'handleSubmitReview')) {
      matched.push({ repairNum: 2, id, index: idx, el });
    }
  }
  if (el.file && el.file.includes('ClientReviewsView.tsx')) {
    if (el.elementName && (el.elementName.includes('isSubmitting') || el.handler === 'handleSubmitReview')) {
      matched.push({ repairNum: 3, id, index: idx, el });
    }
  }
  if (el.file && el.file.includes('FreelancerInvoicesView.tsx')) {
    if (el.handler === 'handlePrint' || (el.elementName && el.elementName.includes('Print'))) {
      matched.push({ repairNum: 4, id, index: idx, el });
    }
  }
  if (el.file && el.file.includes('InvoicesView.tsx') && el.route.includes('client')) {
    if (el.handler === 'handlePrint' || (el.elementName && el.elementName.includes('Print'))) {
      matched.push({ repairNum: 5, id, index: idx, el });
    }
  }
  if (el.file && el.file.includes('CalendarView.tsx')) {
    if (el.handler === 'onClick' && el.elementName && el.elementName.includes('setFilter')) {
      matched.push({ repairNum: 6, id, index: idx, el });
    }
  }
});

console.log('Matched repaired elements:');
matched.forEach(m => {
  console.log(`Repair #${m.repairNum} -> ${m.id} (index ${m.index})`);
  console.log(`  File: ${m.el.file}`);
  console.log(`  Route: ${m.el.route}`);
  console.log(`  Type: ${m.el.elementType}`);
  console.log(`  Handler: ${m.el.handler}`);
  console.log(`  Element: ${m.el.elementName}`);
  console.log('---');
});

