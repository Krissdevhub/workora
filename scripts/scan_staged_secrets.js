const fs = require('fs');
const { execSync } = require('child_process');

// 1. Load actual secrets from .env.local to ensure zero leakage
const envLocal = fs.existsSync('.env.local') ? fs.readFileSync('.env.local', 'utf8') : '';
const realSecrets = [];
envLocal.split('\n').forEach(line => {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
    const val = trimmed.slice(trimmed.indexOf('=') + 1).trim().replace(/^['"]|['"]$/g, '');
    if (val && val.length > 8 && !val.includes('localhost') && !val.includes('WEYVORA') && !val.includes('noreply')) {
      realSecrets.push(val);
    }
  }
});

console.log(`Loaded ${realSecrets.length} reference secret patterns from .env.local.`);

// 2. Get list of staged files
const stagedFiles = execSync('git diff --cached --name-only', { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
console.log(`Scanning ${stagedFiles.length} staged files for security hygiene...`);

const detected = [];

// 3. Generic secret signatures
const regexPatterns = [
  { name: 'Private Key', regex: /-----BEGIN [A-Z0-9_-]+ PRIVATE KEY-----/ },
  { name: 'Stripe Live Secret Key', regex: /sk_live_[0-9a-zA-Z]{24,}/ },
  { name: 'Resend API Key', regex: /re_[0-9a-zA-Z]{24,}/ },
  { name: 'GitHub Personal Access Token', regex: /ghp_[0-9a-zA-Z]{36}/ },
  { name: 'GitHub Fine-grained PAT', regex: /github_pat_[0-9a-zA-Z_]{22,}/ },
  { name: 'Hardcoded JWT Token', regex: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[0-9a-zA-Z_-]{50,}/ }
];

stagedFiles.forEach(file => {
  // Check filename for forbidden patterns
  if (file === '.env' || file === '.env.local' || file === '.env.production' || file.startsWith('.env.')) {
    if (!file.endsWith('.example')) {
      detected.push({ file, reason: 'Forbidden environment file staged' });
      return;
    }
  }

  if (!fs.existsSync(file)) return;
  const stat = fs.statSync(file);
  if (stat.size > 2 * 1024 * 1024) return; // ignore images/binaries

  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    return; // binary
  }

  // Check against real secrets from .env.local
  for (const secret of realSecrets) {
    if (content.includes(secret)) {
      detected.push({ file, reason: 'Contains active environment secret value' });
      break;
    }
  }

  // Check against regex patterns
  for (const p of regexPatterns) {
    if (p.regex.test(content)) {
      if (file.endsWith('.example')) continue;
      detected.push({ file, reason: `Matches ${p.name} pattern` });
      break;
    }
  }
});

if (detected.length > 0) {
  console.error('\n❌ SECRET SCAN FAILED! Sensitive patterns detected in:');
  detected.forEach(d => console.error(`  - ${d.file} [${d.reason}]`));
  process.exit(1);
} else {
  console.log(`\n✅ SECRET SCAN PASSED: All ${stagedFiles.length} staged files are completely clean.`);
}

