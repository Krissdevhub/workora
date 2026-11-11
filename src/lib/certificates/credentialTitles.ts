/**
 * Assessment-Derived Official Credential Titles
 * Derives professional, standardized titles from genuine Workora skill evaluations
 * without claiming unauthorized external accreditation.
 */
export function getAssessmentCredentialTitle(skillOrAssessmentTitle: string): string {
  const normalized = (skillOrAssessmentTitle || "").toLowerCase().trim();

  if (normalized.includes("typescript")) {
    return "Workora Certified — TypeScript Systems Developer";
  }
  if (normalized.includes("next.js") || (normalized.includes("react") && normalized.includes("full stack"))) {
    return "Workora Certified — Next.js & React Full Stack Architect";
  }
  if (normalized.includes("postgresql") || normalized.includes("database")) {
    return "Workora Certified — PostgreSQL Database Architect";
  }
  if (normalized.includes("cloud") || normalized.includes("devops") || normalized.includes("kubernetes")) {
    return "Workora Certified — Cloud & DevOps Architect";
  }
  if (normalized.includes("ui/ux") || normalized.includes("design system") || normalized.includes("accessible")) {
    return "Workora Certified — UI/UX & Design Systems Architect";
  }

  return `Workora Certified — ${skillOrAssessmentTitle} Specialist`;
}

/**
 * Compact title for marketplace cards and compact proposal badges
 * e.g. "TypeScript Developer", "Next.js Architect"
 */
export function getCompactCredentialTitle(skillOrAssessmentTitle: string): string {
  const normalized = (skillOrAssessmentTitle || "").toLowerCase().trim();

  if (normalized.includes("typescript")) {
    return "TypeScript Developer";
  }
  if (normalized.includes("next.js") || (normalized.includes("react") && normalized.includes("full stack"))) {
    return "Next.js Architect";
  }
  if (normalized.includes("postgresql") || normalized.includes("database")) {
    return "PostgreSQL Architect";
  }
  if (normalized.includes("cloud") || normalized.includes("devops") || normalized.includes("kubernetes")) {
    return "Cloud & DevOps Architect";
  }
  if (normalized.includes("ui/ux") || normalized.includes("design system")) {
    return "UI/UX & Design Systems";
  }

  // Trim generic words
  return skillOrAssessmentTitle.replace(/Architecture|Systems|Specialist/gi, "").trim() || "Specialist";
}

