const fs = require('fs');
const elements = JSON.parse(fs.readFileSync('scripts/discovered_elements.json', 'utf8'));

const routes = new Set();
elements.forEach(el => routes.add(el.route));
console.log('Total unique routes in discovered_elements:', routes.size);
Array.from(routes).sort().forEach(r => {
  if (r.includes('message') || r.includes('msg') || r.includes('chat') || r.includes('contact')) {
    console.log('Matching route:', r);
  }
});

