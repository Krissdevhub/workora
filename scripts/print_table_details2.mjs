import fs from 'fs';

const defs = JSON.parse(fs.readFileSync('scripts/schema_definitions.json', 'utf8'));

const inspectTables2 = [
  'assessments',
  'assessment_questions',
  'assessment_answers',
  'disputes',
  'contracts',
  'milestones',
  'conversations',
  'messages',
  'portfolios',
  'work_experience',
  'education',
  'certificates',
  'assessment_attempts'
];

for (const t of inspectTables2) {
  if (defs[t]) {
    console.log(`\n=== Table: ${t} ===`);
    const props = defs[t].properties || {};
    for (const [col, info] of Object.entries(props)) {
      console.log(`  - ${col} (${info.type || info.format || 'unknown'})${info.description ? ': ' + info.description : ''}`);
    }
  } else {
    console.log(`\n=== Table: ${t} NOT FOUND in defs ===`);
  }
}

