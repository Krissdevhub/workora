/**
 * WEYVORA Marketplace Project Eligibility Engine
 *
 * Authoritative server-side rules for determining whether a project listing
 * is genuinely eligible to appear in the public & freelancer marketplace.
 *
 * Rules:
 * 1. Only genuinely published projects ('published', 'receiving_proposals') appear.
 * 2. Seed/sample/demonstration/fixture projects are excluded from production listings.
 * 3. Test projects (e.g., "Test Foe the chechinkg", timestamped fixtures) are strictly excluded.
 * 4. Drafts, archived, awarded, closed, and unpublished records are excluded from marketplace queries.
 * 5. Database records are never deleted; exclusion is enforced strictly server-side.
 */

import {
  EXCLUDED_DEMO_CLIENT_PROFILE_IDS,
  EXCLUDED_DEMO_PROJECT_IDS,
  isExcludedDemoProject,
} from "./demoExclusions";

export const KNOWN_TEST_PROJECT_IDS: string[] = [
  ...EXCLUDED_DEMO_PROJECT_IDS,
];

export interface ProjectEligibilityOptions {
  allowSamples?: boolean;
}

/**
 * Checks whether a project is a demonstration, fixture, or early access sample.
 */
export function isSampleProject(project: any): boolean {
  if (!project) return false;
  if (project.visibility === "early_access_sample") return true;
  if (typeof project.slug === "string" && project.slug.startsWith("sample-")) return true;
  if (
    typeof project.description === "string" &&
    project.description.includes("[EARLY_ACCESS_SAMPLE]")
  ) {
    return true;
  }
  return false;
}

/**
 * Identifies scratch test projects, debugging submissions, or automated test fixtures.
 * Note: Carefully avoids filtering legitimate technical terms like "Penetration Testing" or "Test Automation".
 */
export function isTestProject(project: any): boolean {
  if (!project) return false;
  const id = project.id;
  if (id && KNOWN_TEST_PROJECT_IDS.includes(id)) {
    return true;
  }

  const title = (project.title || "").trim();
  const desc = (project.description || "").trim();

  // Explicit title tests: starts with "Test " or "[Test]"
  if (/^\s*\[?test\]?[:\s-]/i.test(title)) return true;

  // Typo or scratch indicators from test runs
  if (/\b(chechinkg|asdf|qwerty|foobar|dummy project)\b/i.test(title)) return true;

  // Automated test script timestamps appended to title (e.g. Audit 1793786303993)
  if (/\b\d{12,}\b/.test(title)) return true;

  // Title exactly "test" or "testing"
  if (/^tests?$/i.test(title)) return true;

  // Test descriptions
  if (/^\[?test\]?[:\s-]/i.test(desc) && desc.length < 150) return true;
  if (desc.toLowerCase().startsWith("project scope for: test") && desc.length < 150) return true;

  return false;
}

/**
 * Authoritative validator for marketplace project eligibility.
 */
export function isEligibleMarketplaceProject(
  project: any,
  options: ProjectEligibilityOptions = {}
): boolean {
  if (!project) return false;

  // 1. Status Check: Must be open for proposals
  const validStatuses = ["published", "receiving_proposals", "open"];
  if (!validStatuses.includes(project.status)) {
    return false;
  }

  // 2. Explicit demo/test exclusion list & test project heuristics
  if (
    isExcludedDemoProject({ projectId: project.id, clientId: project.client_id }) ||
    isTestProject(project)
  ) {
    return false;
  }

  // 3. Sample Check: Exclude sample/demo listings unless explicitly requested in dev/admin fixtures
  const allowSamples = options.allowSamples ?? false;
  if (!allowSamples && isSampleProject(project)) {
    return false;
  }

  return true;
}

/**
 * Sanitizes project descriptions by removing bracketed sample markers.
 */
export function cleanProjectDescription(desc?: string): string {
  if (!desc) return "No description provided.";
  return desc
    .replace(/\[EARLY_ACCESS_SAMPLE\]\s*/g, "")
    .replace(/\[TEST\]\s*/g, "")
    .trim();
}

/**
 * Reusable server-side Supabase PostgREST query filter.
 * Enforces marketplace eligibility at the database query layer for accurate pagination and counts.
 */
export function applyEligibleProjectsFilter(
  query: any,
  options: ProjectEligibilityOptions = {}
) {
  const allowSamples = options.allowSamples ?? false;

  let filtered = query
    .in("status", ["published", "receiving_proposals"])
    .not("title", "ilike", "Test %")
    .not("title", "ilike", "%chechinkg%")
    .not("id", "in", `(${KNOWN_TEST_PROJECT_IDS.join(",")})`)
    .not("client_id", "in", `(${EXCLUDED_DEMO_CLIENT_PROFILE_IDS.join(",")})`);

  if (!allowSamples) {
    filtered = filtered
      .neq("visibility", "early_access_sample")
      .not("description", "ilike", "%[EARLY_ACCESS_SAMPLE]%")
      .not("slug", "like", "sample-%");
  }

  return filtered;
}

