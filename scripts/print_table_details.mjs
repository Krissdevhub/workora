import fs from 'fs';

const defs = JSON.parse(fs.readFileSync('scripts/schema_definitions.json', 'utf8'));

const inspectTables = [
  'achievement_types',
  'user_achievements',
  'ledger_entries',
  'withdrawal_requests',
  'reviews',
  'support_tickets',
  'ticket_messages',
  'reports',
  'notification_preferences',
  'user_consents',
  'invitations',
  'project_attachments',
  'commission_records',
  'leaderboard_snapshots'
];

for (const t of inspectTables) {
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

