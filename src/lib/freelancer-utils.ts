/**
 * Workora Freelancer Profile Completion & Evaluation Engine
 *
 * Computes profile strength from authoritative persisted database records
 * using configured weighting across professional identity, technical skills,
 * billing setup, location, and verified portfolio/experience artifacts.
 */

export interface FreelancerProfileCheck {
  key: string;
  label: string;
  weight: number;
  isFilled: boolean;
  helpText: string;
}

export interface FreelancerProfileCompletionResult {
  score: number;
  filledCount: number;
  totalCount: number;
  isReady: boolean;
  missingFields: string[];
  checks: FreelancerProfileCheck[];
}

export function calculateFreelancerProfileCompletion(
  profile: any,
  options?: {
    skills?: string[] | any[];
    experiences?: any[];
    education?: any[];
    portfolio?: any[];
    languages?: string[];
  }
): FreelancerProfileCompletionResult {
  const languagesList =
    Array.isArray(options?.languages) && options.languages.length > 0
      ? options.languages
      : Array.isArray(profile?.languages)
      ? profile.languages
      : [];

  const skillsList =
    Array.isArray(options?.skills) && options.skills.length > 0
      ? options.skills
      : Array.isArray(profile?.skills)
      ? profile.skills
      : [];

  const experiencesList =
    Array.isArray(options?.experiences) && options.experiences.length > 0
      ? options.experiences
      : [];

  const educationList =
    Array.isArray(options?.education) && options.education.length > 0
      ? options.education
      : [];

  const portfolioList =
    Array.isArray(options?.portfolio) && options.portfolio.length > 0
      ? options.portfolio
      : [];

  // Configured completion weights (Total = 100%)
  const checks: FreelancerProfileCheck[] = [
    {
      key: "fullName",
      label: "Legal Full Name",
      weight: 10,
      isFilled: Boolean(
        profile?.full_name &&
        typeof profile.full_name === "string" &&
        profile.full_name.trim().length > 0
      ),
      helpText: "Add your authentic legal name for milestone contract generation",
    },
    {
      key: "headline",
      label: "Professional Headline",
      weight: 15,
      isFilled: Boolean(
        (profile?.professional_headline || profile?.headline) &&
        typeof (profile?.professional_headline || profile?.headline) === "string" &&
        (profile?.professional_headline || profile?.headline).trim().length > 0
      ),
      helpText: "Define your core specialization (e.g. Senior Next.js Architect)",
    },
    {
      key: "bio",
      label: "Professional Bio / Summary",
      weight: 15,
      isFilled: Boolean(
        profile?.bio &&
        typeof profile.bio === "string" &&
        profile.bio.trim().length > 0
      ),
      helpText: "Describe your professional background, expertise, and working approach",
    },
    {
      key: "skills",
      label: "Technical Skills",
      weight: 20,
      isFilled: skillsList.length > 0,
      helpText: "List at least 1 technical proficiency to match with open projects",
    },
    {
      key: "hourlyRate",
      label: "Hourly Billing Rate",
      weight: 10,
      isFilled: Boolean(
        profile?.hourly_rate !== null &&
        profile?.hourly_rate !== undefined &&
        Number(profile?.hourly_rate) > 0
      ),
      helpText: "Set your target hourly rate for hourly milestone contracts",
    },
    {
      key: "country",
      label: "Country of Residence",
      weight: 5,
      isFilled: Boolean(
        profile?.country &&
        typeof profile.country === "string" &&
        profile.country.trim().length > 0
      ),
      helpText: "Specify your country of residence for payment compliance",
    },
    {
      key: "timezone",
      label: "Preferred Timezone",
      weight: 5,
      isFilled: Boolean(
        profile?.timezone &&
        typeof profile.timezone === "string" &&
        profile.timezone.trim().length > 0
      ),
      helpText: "Set your working timezone for client scheduling alignment",
    },
    {
      key: "languages",
      label: "Spoken Languages",
      weight: 5,
      isFilled: languagesList.length > 0,
      helpText: "Add languages you use for professional collaboration",
    },
    {
      key: "experience",
      label: "Work Experience",
      weight: 5,
      isFilled: experiencesList.length > 0,
      helpText: "Document past roles and responsibilities",
    },
    {
      key: "education",
      label: "Education & Qualifications",
      weight: 5,
      isFilled: educationList.length > 0,
      helpText: "Share university degrees or technical diplomas",
    },
    {
      key: "portfolio",
      label: "Portfolio Projects",
      weight: 5,
      isFilled: portfolioList.length > 0,
      helpText: "Showcase completed projects with links and deliverables",
    },
  ];

  let weightedScore = 0;
  const missingFields: string[] = [];

  for (const check of checks) {
    if (check.isFilled) {
      weightedScore += check.weight;
    } else {
      missingFields.push(check.label);
    }
  }

  const score = Math.min(100, Math.round(weightedScore));
  const filledCount = checks.filter((c) => c.isFilled).length;
  const totalCount = checks.length;

  return {
    score,
    filledCount,
    totalCount,
    isReady: score >= 100,
    missingFields,
    checks,
  };
}

/**
 * Evaluates whether a record from the portfolios table is an authentic portfolio/case-study project.
 * Strictly filters out proposal templates ("template:proposal", JSON with coverLetter)
 * and packaged services ("service:packaged_offering", JSON with packages).
 */
export function isGenuinePortfolioProject(row: any): boolean {
  if (!row) return false;

  // 1. Check skills tags
  const skills: string[] = Array.isArray(row.skills) ? row.skills : [];
  if (
    skills.some(
      (s) =>
        typeof s === "string" &&
        (s.startsWith("template:") || s.startsWith("service:") || s === "proposal_template")
    )
  ) {
    return false;
  }

  // 2. Check title prefix
  const title = String(row.title || "").trim();
  if (
    title.toLowerCase().startsWith("template -") ||
    title.toLowerCase().startsWith("template:") ||
    title.toLowerCase().startsWith("proposal template")
  ) {
    return false;
  }

  // 3. Check JSON structure in description for proposal template or packaged service fields
  const desc = String(row.description || "").trim();
  if (desc.startsWith("{") && desc.endsWith("}")) {
    try {
      const parsed = JSON.parse(desc);
      if (
        parsed.coverLetter !== undefined ||
        parsed.defaultDeliveryDays !== undefined ||
        parsed.basicPackage !== undefined ||
        parsed.standardPackage !== undefined ||
        parsed.premiumPackage !== undefined
      ) {
        return false;
      }
    } catch {
      // Standard multiline text description
    }
  }

  return true;
}
