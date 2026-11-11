/**
 * Workora AI-Powered Skill Assessment Engine - Proctoring & Anti-Cheating Architecture
 * Strict, certificate-only proctoring for verified credential evaluations.
 */

export type AssessmentMode = "practice" | "certificate";

export type IntegrityEventType =
  | "FULLSCREEN_EXIT"
  | "FULLSCREEN_ENTER"
  | "WINDOW_BLUR"
  | "WINDOW_FOCUS"
  | "VISIBILITY_HIDDEN"
  | "VISIBILITY_VISIBLE"
  | "COPY_ATTEMPT"
  | "PASTE_ATTEMPT"
  | "CUT_ATTEMPT"
  | "CONTEXT_MENU"
  | "SCREENSHOT_SIGNAL"
  | "KEY_SHORTCUT_BLOCKED"
  | "PAGE_NAV_ATTEMPT";

export type IntegritySeverity = "LOW" | "MEDIUM" | "HIGH";

export type IntegrityReviewStatus =
  | "CLEARED"
  | "FLAGGED_FOR_REVIEW"
  | "VIOLATION_CONFIRMED";

export interface IntegrityEvent {
  id: string;
  type: IntegrityEventType;
  severity: IntegritySeverity;
  timestamp: string;
  durationSeconds?: number;
  detail: string;
}

export interface IntegrityMetrics {
  fullscreenExits: number;
  focusLostCount: number;
  totalDurationAwaySeconds: number;
  clipboardAttempts: number;
  screenshotSignals: number;
}

export interface CooldownRecord {
  userId: string;
  candidateName: string;
  attemptId: string;
  assessmentSlug: string;
  reason: string;
  cooldownStartedAt: string;
  cooldownUntil: string;
  status: "active" | "lifted" | "appealed";
  appeal?: {
    status: "NONE" | "SUBMITTED" | "APPROVED" | "REJECTED";
    submittedAt: string;
    reason: string;
    adminNotes?: string;
  };
}

export interface IntegrityReviewDecision {
  decision: IntegrityReviewStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  notes?: string;
}

export interface AttemptProctoringData {
  mode: AssessmentMode;
  isProctored: boolean;
  consentGivenAt?: string;
  integrityStatus: IntegrityReviewStatus;
  events: IntegrityEvent[];
  metrics: IntegrityMetrics;
  review?: IntegrityReviewDecision;
  cooldownUntil?: string;
  appeal?: {
    status: "NONE" | "SUBMITTED" | "APPROVED" | "REJECTED";
    submittedAt?: string;
    reason?: string;
    adminNotes?: string;
  };
}

/**
 * Proctoring Threshold Configuration
 */
export const PROCTORING_CONFIG = {
  // Fullscreen policy
  maxFullscreenExitsLow: 1, // Single accidental exit is LOW
  maxFullscreenExitsMedium: 2, // 2 exits is MEDIUM
  maxFullscreenExitsHigh: 4, // >= 4 exits triggers HIGH severity

  // Focus loss policy (duration away in seconds)
  focusLossShortSeconds: 5, // < 5s is LOW
  focusLossModerateSeconds: 15, // 5-15s is MEDIUM
  focusLossSevereSeconds: 30, // > 30s is HIGH

  // Max allowed blur count
  maxFocusLostCountMedium: 3,
  maxFocusLostCountHigh: 6,

  // Clipboard & capture attempts
  maxClipboardAttemptsMedium: 2,
  maxClipboardAttemptsHigh: 4,

  // Cooldown duration
  cooldownDays: 7,
};

/**
 * Classify single integrity event severity based on technical parameters
 */
export function classifyEvent(
  type: IntegrityEventType,
  durationSeconds: number = 0,
  occurrenceCount: number = 1
): IntegritySeverity {
  switch (type) {
    case "FULLSCREEN_EXIT":
      if (occurrenceCount <= PROCTORING_CONFIG.maxFullscreenExitsLow) return "LOW";
      if (occurrenceCount <= PROCTORING_CONFIG.maxFullscreenExitsMedium) return "MEDIUM";
      return "HIGH";

    case "WINDOW_BLUR":
    case "VISIBILITY_HIDDEN":
      if (durationSeconds < PROCTORING_CONFIG.focusLossShortSeconds && occurrenceCount <= 2) {
        return "LOW";
      }
      if (durationSeconds < PROCTORING_CONFIG.focusLossModerateSeconds || occurrenceCount <= 4) {
        return "MEDIUM";
      }
      return "HIGH";

    case "COPY_ATTEMPT":
    case "PASTE_ATTEMPT":
    case "CUT_ATTEMPT":
      if (occurrenceCount <= 1) return "MEDIUM";
      return "HIGH";

    case "SCREENSHOT_SIGNAL":
      if (occurrenceCount <= 1) return "LOW";
      return "MEDIUM";

    case "CONTEXT_MENU":
    case "KEY_SHORTCUT_BLOCKED":
      if (occurrenceCount <= 2) return "LOW";
      return "MEDIUM";

    case "PAGE_NAV_ATTEMPT":
      return "MEDIUM";

    default:
      return "LOW";
  }
}

/**
 * Determine overall attempt integrity classification based on accumulated events & metrics
 */
export function evaluateAttemptIntegrity(
  events: IntegrityEvent[],
  metrics: IntegrityMetrics
): {
  status: IntegrityReviewStatus;
  summary: string;
  violations: string[];
} {
  const violations: string[] = [];
  const highEvents = events.filter((e) => e.severity === "HIGH");
  const mediumEvents = events.filter((e) => e.severity === "MEDIUM");

  // Check 1: Severe fullscreen abandonment
  if (metrics.fullscreenExits >= PROCTORING_CONFIG.maxFullscreenExitsHigh) {
    violations.push(`Repeated fullscreen exits (${metrics.fullscreenExits} occurrences) exceeding integrity threshold.`);
  }

  // Check 2: Excessive focus absence
  if (metrics.totalDurationAwaySeconds >= PROCTORING_CONFIG.focusLossSevereSeconds) {
    violations.push(`Prolonged window absence (${metrics.totalDurationAwaySeconds}s away from evaluation).`);
  } else if (metrics.focusLostCount >= PROCTORING_CONFIG.maxFocusLostCountHigh) {
    violations.push(`Repeated window switching (${metrics.focusLostCount} focus loss events).`);
  }

  // Check 3: Active clipboard circumvention attempts
  if (metrics.clipboardAttempts >= PROCTORING_CONFIG.maxClipboardAttemptsHigh) {
    violations.push(`Multiple prohibited copy/paste keyboard shortcuts intercepted (${metrics.clipboardAttempts} attempts).`);
  }

  // Final Decision Matrix
  if (violations.length > 0 || highEvents.length >= 2) {
    return {
      status: "VIOLATION_CONFIRMED",
      summary: "Severe integrity violation detected during proctored evaluation.",
      violations,
    };
  }

  if (mediumEvents.length >= 2 || metrics.fullscreenExits >= 2 || metrics.totalDurationAwaySeconds >= 10) {
    return {
      status: "FLAGGED_FOR_REVIEW",
      summary: "Evaluation completed with moderate environmental flags. Placed in administrative review queue.",
      violations: [
        metrics.fullscreenExits > 0 ? `${metrics.fullscreenExits} fullscreen exit(s)` : "",
        metrics.totalDurationAwaySeconds > 0 ? `${metrics.totalDurationAwaySeconds}s total focus absence` : "",
      ].filter(Boolean),
    };
  }

  return {
    status: "CLEARED",
    summary: "Evaluation completed with clear proctoring signals. No disqualifying events detected.",
    violations: [],
  };
}

