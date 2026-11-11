const fs = require('fs');
const elements = JSON.parse(fs.readFileSync('scripts/discovered_elements.json', 'utf8'));
elements.forEach((el, idx) => {
  if (el.file && (el.file.toLowerCase().includes('message') || el.route.includes('messages'))) {
    const elmId = 'ELM-' + String(idx + 1).padStart(3, '0');
    console.log(`Index: ${idx} | ID: ${elmId} | File: ${el.file} | Type: ${el.elementType} | Handler: ${el.handler} | Element: ${el.elementName ? el.elementName.slice(0, 35) : ''} | Route: ${el.route}`);
  }
});

