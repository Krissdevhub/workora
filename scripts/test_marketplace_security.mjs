import { maskContactInformation } from "../src/lib/privacy/contactMasker.ts";
import { isSampleProject } from "../src/lib/marketplace/sampleListings.ts";

function runTests() {
  console.log("=== WORKORA MARKETPLACE SECURITY & PRIVACY VERIFICATION ===");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  // 1. Contact Masking - Email
  const emailTest = "Contact me at dev@workora.pro for details.";
  const emailMasked = maskContactInformation(emailTest);
  assert(emailMasked.hasViolations, "Detected standard email");
  assert(emailMasked.maskedText === "Contact me at *** for details.", "Masked standard email correctly");

  // 2. Contact Masking - Obfuscated Email
  const obfEmailTest = "Write me at john [at] company [dot] com or alice (at) domain (dot) org";
  const obfMasked = maskContactInformation(obfEmailTest);
  assert(obfMasked.hasViolations, "Detected obfuscated email patterns");
  assert(!obfMasked.maskedText.includes("[at]") && !obfMasked.maskedText.includes("(at)"), "Masked obfuscated emails");

  // 3. Contact Masking - Phone Numbers
  const phoneTest = "Call my cell: +1 (555) 234-5678 or +91 9876543210";
  const phoneMasked = maskContactInformation(phoneTest);
  assert(phoneMasked.hasViolations, "Detected international phone numbers");
  assert(!phoneMasked.maskedText.includes("555") && !phoneMasked.maskedText.includes("9876543210"), "Masked phone numbers");

  // 4. Contact Masking - Spaced Phone Digits
  const spacedPhoneTest = "My number is 9 8 7 6 5 4 3 2 1 0 call fast";
  const spacedMasked = maskContactInformation(spacedPhoneTest);
  assert(spacedMasked.hasViolations, "Detected spaced phone digits bypass attempt");
  assert(spacedMasked.maskedText.includes("***"), "Masked spaced digits");

  // 5. Contact Masking - Telegram & WhatsApp
  const socialTest = "Reach me on Telegram: t.me/cryptodev or @my_telegram or wa.me/14155552671";
  const socialMasked = maskContactInformation(socialTest);
  console.log("socialMasked:", socialMasked.maskedText);
  assert(socialMasked.hasViolations, "Detected WhatsApp & Telegram links");
  assert(!socialMasked.maskedText.includes("t.me/") && !socialMasked.maskedText.includes("wa.me/"), "Masked external social rails");

  // 6. Contact Masking - Meeting bypass URLs
  const meetingTest = "Let's jump on Zoom: https://zoom.us/j/9876543210 or Google Meet: meet.google.com/xyz-abcd-efg";
  const meetingMasked = maskContactInformation(meetingTest);
  console.log("meetingMasked:", meetingMasked.maskedText);
  assert(meetingMasked.hasViolations, "Detected external meeting URLs");
  assert(!meetingMasked.maskedText.includes("zoom.us") && !meetingMasked.maskedText.includes("meet.google.com"), "Masked video call URLs");

  // 7. Legitimate text should remain untouched
  const legitTest = "I have 8 years of React and Next.js experience. My rate is $75/hr and I can start Monday.";
  const legitResult = maskContactInformation(legitTest);
  assert(!legitResult.hasViolations, "Legitimate proposal text has no violations");
  assert(legitResult.maskedText === legitTest, "Legitimate text remains completely untouched");

  // 8. Sample project detection
  const sampleProject1 = {
    visibility: "early_access_sample",
    description: "Regular project description",
  };
  const sampleProject2 = {
    visibility: "public",
    description: "[EARLY_ACCESS_SAMPLE] Full stack dev needed",
  };
  const sampleProject3 = {
    slug: "sample-nextjs-migration-2",
    description: "Some description",
  };
  const realProject = {
    visibility: "public",
    slug: "enterprise-saas-platform-12345",
    description: "Live client project for real development.",
  };

  assert(isSampleProject(sampleProject1), "Detected sample project by visibility");
  assert(isSampleProject(sampleProject2), "Detected sample project by [EARLY_ACCESS_SAMPLE] tag");
  assert(isSampleProject(sampleProject3), "Detected sample project by slug prefix");
  assert(!isSampleProject(realProject), "Real project correctly identified as NOT a sample");

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runTests();
