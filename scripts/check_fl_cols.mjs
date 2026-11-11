import fs from 'fs';

const defs = JSON.parse(fs.readFileSync('scripts/schema_definitions.json', 'utf8'));

if (defs['freelancer_profiles']) {
  console.log('freelancer_profiles columns:');
  for (const [k, v] of Object.entries(defs['freelancer_profiles'].properties)) {
    console.log(`  - ${k}: ${v.type} (${v.format || ''})`);
  }
}

