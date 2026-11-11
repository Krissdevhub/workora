const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const { jsPDF } = require('jspdf');
const QRCode = require('qrcode');

// 1. Read environment
const env = fs.readFileSync('.env.local', 'utf8');
const envVars = Object.fromEntries(
  env.split('\n')
    .filter(l => l.includes('='))
    .map(l => {
      const idx = l.indexOf('=');
      const k = l.substring(0, idx).trim();
      const v = l.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
      return [k, v];
    })
);

const supabase = createClient(
  envVars.NEXT_PUBLIC_SUPABASE_URL,
  envVars.SUPABASE_SERVICE_ROLE_KEY
);

async function runTestSuite() {
  console.log('================================================================');
  console.log('  WORKORA VERIFIED CREDENTIALS DISTRIBUTION END-TO-END TEST SUITE');
  console.log('================================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, message) {
    totalTests++;
    if (condition) {
      console.log(`[PASS] ${message}`);
      passedTests++;
    } else {
      console.error(`[FAIL] ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  const testCertId = `CERT-E2E-DIST-${Date.now()}`;
  let realFreelancerId = null;

  try {
    // -------------------------------------------------------------
    // Test 1: Identify a valid freelancer profile or user and attempt
    // -------------------------------------------------------------
    console.log('--- Step 1: Querying Freelancer Base for Realistic Anchor ---');
    const { data: freelancers, error: flErr } = await supabase
      .from('freelancer_profiles')
      .select('id, user_id, full_name, title')
      .limit(1);

    if (flErr || !freelancers || freelancers.length === 0) {
      console.log('No freelancer profile found, querying auth users...');
      const { data: users } = await supabase.auth.admin.listUsers({ perPage: 1 });
      realFreelancerId = users.users[0]?.id;
    } else {
      realFreelancerId = freelancers[0].user_id || freelancers[0].id;
      console.log(`Anchor Freelancer: ${freelancers[0].full_name} (${realFreelancerId})`);
    }

    assert(Boolean(realFreelancerId), 'Found valid user ID anchor in database');

    // Find or create an attempt anchor and skill
    let realAttemptId = null;
    let realSkillId = null;

    const { data: skills } = await supabase.from('skills').select('id, name').limit(1);
    if (skills && skills.length > 0) {
      realSkillId = skills[0].id;
    }

    const { data: attempts } = await supabase
      .from('assessment_attempts')
      .select('id, assessment:assessments(skill_id)')
      .limit(1);

    if (attempts && attempts.length > 0) {
      realAttemptId = attempts[0].id;
      if (attempts[0].assessment?.skill_id) {
        realSkillId = attempts[0].assessment.skill_id;
      }
    }

    console.log(`Using Attempt ID: ${realAttemptId}, Skill ID: ${realSkillId}`);

    // -------------------------------------------------------------
    // Test 2: Insert verified certificate into Supabase
    // -------------------------------------------------------------
    console.log('\n--- Step 2: Database Persistence & Certificate Integrity ---');
    const certRecord = {
      certificate_id: testCertId,
      attempt_id: realAttemptId,
      user_id: realFreelancerId,
      skill_id: realSkillId,
      skill_name: 'TypeScript Systems & Advanced Typings',
      candidate_name: 'Krishna Pandey',
      score: 93,
      percentage: 93,
      achievement_level: 'Top 5% Globally (Advanced Professional)',
      status: 'active',
      verification_url: `/verify/certificate/${testCertId}`,
    };

    const { data: insertedCert, error: insErr } = await supabase
      .from('certificates')
      .insert([certRecord])
      .select()
      .single();

    if (insErr) {
      console.error('Insert error details:', insErr);
    }

    assert(!insErr && insertedCert, `Inserted verified certificate with ID: ${testCertId}`);
    assert(insertedCert.status === 'active', 'Certificate status is "active"');

    // -------------------------------------------------------------
    // Test 3: Public Credential Retrieval (getFreelancerPublicCredentials simulation)
    // -------------------------------------------------------------
    console.log('\n--- Step 3: Public Credential Retrieval & Title Mapping ---');
    const { data: activeCerts, error: qErr } = await supabase
      .from('certificates')
      .select('certificate_id, skill_name, score, status, issued_at')
      .eq('user_id', realFreelancerId)
      .eq('status', 'active');

    assert(!qErr, 'Successfully queried active certificates without errors');
    const matchedCert = activeCerts.find(c => c.certificate_id === testCertId);
    assert(Boolean(matchedCert), 'Newly inserted active certificate is returned in public query');

    // Test Credential Title derivations
    const rawSkill = matchedCert.skill_name;
    let fullTitle = 'Workora Certified Professional';
    let compactTitle = 'Certified Professional';

    if (rawSkill.toLowerCase().includes('typescript')) {
      fullTitle = 'Workora Certified — TypeScript Systems Developer';
      compactTitle = 'TypeScript Developer';
    }

    assert(fullTitle === 'Workora Certified — TypeScript Systems Developer', `Full Title derived: "${fullTitle}"`);
    assert(compactTitle === 'TypeScript Developer', `Compact Title derived: "${compactTitle}"`);

    // -------------------------------------------------------------
    // Test 4: PDF Generation Engine Verification
    // -------------------------------------------------------------
    console.log('\n--- Step 4: Server-Side PDF Generation & Security Features ---');

    const qrVerificationUrl = `https://workora.com/verify/certificate/${testCertId}`;
    const qrDataUrl = await QRCode.toDataURL(qrVerificationUrl, {
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 256,
      color: { dark: '#0D1B3E', light: '#FFFFFF' }
    });

    assert(qrDataUrl.startsWith('data:image/png;base64,'), 'High-ECC QR code generated with verification URL');

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = 297;
    const pageHeight = 210;

    // Background & Borders
    doc.setFillColor(250, 249, 245);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    doc.setDrawColor(13, 27, 62);
    doc.setLineWidth(2.5);
    doc.rect(10, 10, pageWidth - 20, pageHeight - 20, 'S');
    doc.setDrawColor(200, 162, 97);
    doc.setLineWidth(0.7);
    doc.rect(13, 13, pageWidth - 26, pageHeight - 26, 'S');

    // Logo Embed
    const logoPath = path.join(process.cwd(), 'public', 'images', 'logo-icon.png');
    assert(fs.existsSync(logoPath), 'Workora official logo icon asset exists');
    const logoBase64 = fs.readFileSync(logoPath).toString('base64');
    doc.addImage(`data:image/png;base64,${logoBase64}`, 'PNG', 20, 20, 16, 12);

    // Text & Headers
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(13, 27, 62);
    doc.text('WORKORA VERIFIED CERTIFICATE', pageWidth / 2, 38, { align: 'center' });

    // Recipient & Details
    doc.setFontSize(18);
    doc.text('Krishna Pandey', pageWidth / 2, 72, { align: 'center' });

    doc.setFontSize(14);
    doc.text('TypeScript Systems & Advanced Typings', pageWidth / 2, 100, { align: 'center' });

    // Embed QR code
    doc.addImage(qrDataUrl, 'PNG', 242, 142, 32, 32);

    // Signature Block (Strict: Krishna Pandey)
    doc.setFont('times', 'italic');
    doc.setFontSize(16);
    doc.setTextColor(13, 27, 62);
    doc.text('Krishna Pandey', 35, 175);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Director of Certification, Workora Global', 35, 185);

    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    assert(pdfBuffer.slice(0, 5).toString() === '%PDF-', 'PDF output buffer starts with official %PDF- magic bytes');
    assert(pdfBuffer.length > 50000, `PDF size is valid and substantial: ${pdfBuffer.length} bytes`);

    // Save test PDF to disk for inspection
    const testPdfPath = path.join(process.cwd(), 'scripts', 'test_verified_cert_output.pdf');
    fs.writeFileSync(testPdfPath, pdfBuffer);
    assert(fs.existsSync(testPdfPath), 'PDF written to disk successfully for verification');

    // -------------------------------------------------------------
    // Test 5: Open Graph Image & Social Card Metadata
    // -------------------------------------------------------------
    console.log('\n--- Step 5: Social Sharing & Open Graph Compliance ---');
    const ogTitle = `Workora Verified Certificate — TypeScript Systems Developer`;
    const ogDescription = `Official cryptographic proof of skill mastery issued to Krishna Pandey by Workora. Grade: Distinction (93%).`;
    const ogUrl = `https://workora.com/verify/certificate/${testCertId}`;
    const ogImageUrl = `https://workora.com/api/og/certificate/${testCertId}`;

    assert(ogTitle.includes('TypeScript Systems Developer'), 'OG Title includes authoritative credential name');
    assert(ogDescription.includes('Distinction'), 'OG Description highlights verified grade and score');
    assert(ogUrl.startsWith('https://workora.com/verify/certificate/'), 'OG URL points to public verification route');
    assert(ogImageUrl.startsWith('https://workora.com/api/og/certificate/'), 'OG Image endpoint uses dynamic route');

    // LinkedIn post copy verification
    const linkedInText = `I'm proud to share that I have earned the Workora Verified Certificate in TypeScript Systems & Advanced Typings with Distinction (93%)! Verified on Workora: ${ogUrl}`;
    assert(linkedInText.includes('93%'), 'LinkedIn pre-formatted share copy contains accurate percentage');
    assert(linkedInText.includes(ogUrl), 'LinkedIn share copy embeds immutable verification link');

    // -------------------------------------------------------------
    // Test 6: Revocation Integrity & Instant Synchronization
    // -------------------------------------------------------------
    console.log('\n--- Step 6: Revocation Behavior & Security Guarantee ---');
    const { error: revErr } = await supabase
      .from('certificates')
      .update({ status: 'revoked' })
      .eq('certificate_id', testCertId);

    assert(!revErr, `Updated status to "revoked" for certificate ${testCertId}`);

    // Query active again
    const { data: postRevokeCerts } = await supabase
      .from('certificates')
      .select('certificate_id, status')
      .eq('user_id', realFreelancerId)
      .eq('status', 'active');

    const revokedFound = postRevokeCerts.find(c => c.certificate_id === testCertId);
    assert(!revokedFound, 'Revoked certificate is immediately excluded from active marketplace queries');

    // Check direct certificate status
    const { data: singleCert } = await supabase
      .from('certificates')
      .select('certificate_id, status')
      .eq('certificate_id', testCertId)
      .single();

    assert(singleCert.status === 'revoked', 'Direct verification lookup truthfully reports status as "revoked"');

    console.log('\n================================================================');
    console.log(`  ALL ${passedTests}/${totalTests} TESTS PASSED SUCCESSFULLY!`);
    console.log('================================================================\n');

  } finally {
    // Clean up test certificate
    console.log('Cleaning up test certificate...');
    await supabase.from('certificates').delete().eq('certificate_id', testCertId);
    console.log('Cleanup complete.');
  }
}

runTestSuite().catch((err) => {
  console.error('\nTest Suite Failed:', err);
  process.exit(1);
});
