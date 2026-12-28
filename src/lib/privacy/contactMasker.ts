/**
 * WEYVORA Contact Masking & Anti-Circumvention Protection Engine
 *
 * Scans user messages, proposals, and profile fields for direct contact details,
 * replaces prohibited strings with '***', and provides audit feedback.
 */

export interface MaskResult {
  maskedText: string;
  hasViolations: boolean;
  violationTypes: string[];
  warningMessage?: string;
  violationsCount: number;
}

export function maskContactInformation(input: string): MaskResult {
  if (!input || typeof input !== "string") {
    return {
      maskedText: "",
      hasViolations: false,
      violationTypes: [],
      violationsCount: 0,
    };
  }

  let text = input;
  const violationTypes: Set<string> = new Set();
  let count = 0;

  // 1. Direct Meeting / Telephony Bypass Links (Zoom, Google Meet, Calendly, Teams)
  // Run before phone/url numbers so URL paths with digits aren't mangled first
  const meetingLinksRegex =
    /(?:https?:\/\/)?(?:[a-zA-Z0-9-]+\.)?(?:zoom\.us\/(?:j\/[0-9]+|my\/[a-zA-Z0-9._]+)|meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}|teams\.microsoft\.com\/l\/meetup-join\/[a-zA-Z0-9%._/-]+|calendly\.com\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)?)/gi;
  text = text.replace(meetingLinksRegex, () => {
    violationTypes.add("meeting_bypass");
    count++;
    return "***";
  });

  // 2. WhatsApp / Telegram Direct URLs & Short Links
  // E.g. https://wa.me/1234567890, wa.me/12345, t.me/username, telegram.me/username
  const messagingUrlsRegex =
    /(?:https?:\/\/)?(?:wa\.me\/[0-9+]+|t\.me\/[a-zA-Z0-9_]+|telegram\.me\/[a-zA-Z0-9_]+)/gi;
  text = text.replace(messagingUrlsRegex, () => {
    violationTypes.add("messaging_handle");
    count++;
    return "***";
  });

  // 3. Messaging Named Handles
  // E.g. "telegram: @username", "whatsapp: +12345", "skype: user.name", "wechat: id"
  const namedHandlesRegex =
    /\b(?:whatsapp|telegram|skype|wechat|viber)\s*[:=\-]?\s*@?[a-zA-Z0-9._\-]{3,35}\b/gi;
  text = text.replace(namedHandlesRegex, () => {
    violationTypes.add("messaging_handle");
    count++;
    return "***";
  });

  // 4. Off-Platform Social Media Handles & Profiles
  // E.g. instagram.com/name, linkedin.com/in/name, twitter.com/name, x.com/name
  const socialHandlesRegex =
    /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com\/|facebook\.com\/|linkedin\.com\/in\/|twitter\.com\/|x\.com\/)[a-zA-Z0-9._-]+/gi;
  text = text.replace(socialHandlesRegex, () => {
    violationTypes.add("social_link");
    count++;
    return "***";
  });

  // 5. Obfuscated Email Addresses (e.g. user [at] example [dot] com, user(at)domain.com)
  const obfuscatedEmailRegex =
    /\b[A-Za-z0-9._%+-]+\s*(?:\[\s*(?:at|@)\s*\]|\(\s*(?:at|@)\s*\)|\s+(?:at|@)\s+)\s*[A-Za-z0-9.-]+\s*(?:\[\s*(?:dot|\.)\s*\]|\(\s*(?:dot|\.)\s*\)|\s+(?:dot|\.)\s+)\s*[A-Za-z]{2,}\b/gi;
  text = text.replace(obfuscatedEmailRegex, () => {
    violationTypes.add("obfuscated_email");
    count++;
    return "***";
  });

  // 6. Standard Email Addresses (e.g. user@example.com)
  const standardEmailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gi;
  text = text.replace(standardEmailRegex, () => {
    violationTypes.add("email");
    count++;
    return "***";
  });

  // 7. Spaced-out Phone Numbers (e.g. 9 8 7 6 5 4 3 2 1 0 or 9-8-7-6-5-4-3-2-1-0)
  const spacedPhoneRegex = /\b(?:\d[\s.-]){7,13}\d\b/g;
  text = text.replace(spacedPhoneRegex, () => {
    violationTypes.add("phone");
    count++;
    return "***";
  });

  // 8. Formatted International & Domestic Phone Numbers
  // E.g. +91 9876543210, +1 (555) 123-4567, 9876543210, (123) 456-7890
  const phoneRegex =
    /(?:\+?\d{1,4}[-.\s]?)?\(?\d{2,5}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,5}\b/g;
  text = text.replace(phoneRegex, (match) => {
    // Only mask if the match contains at least 8 digits (to avoid masking small quantities/years)
    const digitsOnly = match.replace(/\D/g, "");
    if (digitsOnly.length >= 8 && digitsOnly.length <= 15) {
      violationTypes.add("phone");
      count++;
      return "***";
    }
    return match;
  });

  const hasViolations = count > 0;
  const warningMessage = hasViolations
    ? "To protect your account and maintain platform security, direct contact information is not allowed. Your message was delivered with contact information hidden."
    : undefined;

  return {
    maskedText: text,
    hasViolations,
    violationTypes: Array.from(violationTypes),
    warningMessage,
    violationsCount: count,
  };
}
