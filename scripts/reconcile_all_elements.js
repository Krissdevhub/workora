const fs = require('fs');

const elements = JSON.parse(fs.readFileSync('scripts/discovered_elements.json', 'utf8'));

console.log(`Loaded ${elements.length} discovered elements.`);

// Check for any mention of OAuth or Google or GitHub or WebRTC
elements.forEach((el, idx) => {
  const id = 'ELM-' + String(idx + 1).padStart(3, '0');
  const name = (el.elementName || '').toLowerCase();
  const file = (el.file || '').toLowerCase();
  const func = (el.intendedFunction || '').toLowerCase();
  
  if (name.includes('google') || name.includes('github') || name.includes('oauth') || name.includes('webrtc') || name.includes('video call') || func.includes('oauth')) {
    console.log(`Found candidate: ${id} | ${el.elementName} | ${el.file} | ${el.route}`);
  }
});
console.log('Search complete.');

