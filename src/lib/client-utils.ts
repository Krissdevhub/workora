export interface VerificationDocumentMetadata {
  bucket: string;
  path: string;
  fileName: string;
  fileSize: string;
  mimeType?: string;
  uploadedAt: string;
}

export interface ClientHiringMetadata {
  saved_freelancer_ids?: string[];
  phone?: string;
  state?: string;
  city?: string;
  address?: string;
  linkedin?: string;
  language?: string;
  logo_url?: string;
  hiring_summary?: string;
  verification_doc?: VerificationDocumentMetadata;
  contact_email?: string;
  date_format?: string;
  currency_preference?: string;
}

export const CLIENT_INDUSTRY_OPTIONS = [
  "Software & Technology",
  "FinTech & Banking",
  "AI & Machine Learning",
  "Healthcare & Life Sciences",
  "E-Commerce & Retail",
  "Media & Creative Agency",
  "Consulting & Professional Services",
  "Education & EdTech",
  "Hardware & IoT Engineering",
] as const;

export const CLIENT_COMPANY_SIZE_OPTIONS = [
  { value: "1-10 employees", label: "1-10 employees (Startup / Boutique)" },
  { value: "11-50 employees", label: "11-50 employees (Growth Stage)" },
  { value: "51-200 employees", label: "51-200 employees (Mid-Market)" },
  { value: "201-1000 employees", label: "201-1000 employees (Enterprise)" },
  { value: "1000+ employees", label: "1000+ employees (Global Enterprise)" },
] as const;

const LEGACY_INDUSTRY_MAP: Record<string, string> = {
  "Information Technology & Software": "Software & Technology",
  "Financial Services & Fintech": "FinTech & Banking",
  "E-commerce & Retail": "E-Commerce & Retail",
  "Media, Entertainment & Gaming": "Media & Creative Agency",
};

const LEGACY_COMPANY_SIZE_MAP: Record<string, string> = {
  "Solo Entrepreneur / Startup (1-2)": "1-10 employees",
  "Small Team (3-10 employees)": "1-10 employees",
  "Growing Business (11-50 employees)": "11-50 employees",
  "Mid-Market (51-200 employees)": "51-200 employees",
  "Enterprise (201+ employees)": "201-1000 employees",
};

export function normalizeClientIndustry(raw?: string | null): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "Software & Technology";
  if (LEGACY_INDUSTRY_MAP[trimmed]) return LEGACY_INDUSTRY_MAP[trimmed];
  if ((CLIENT_INDUSTRY_OPTIONS as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  return "Software & Technology";
}

export function normalizeClientCompanySize(raw?: string | null): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "1-10 employees";
  if (LEGACY_COMPANY_SIZE_MAP[trimmed]) return LEGACY_COMPANY_SIZE_MAP[trimmed];
  if (CLIENT_COMPANY_SIZE_OPTIONS.some((o) => o.value === trimmed)) {
    return trimmed;
  }
  return "1-10 employees";
}

export function parseHiringMetadata(raw?: string | object | null): ClientHiringMetadata {
  if (!raw) return { saved_freelancer_ids: [] };
  if (typeof raw === "object") {
    const obj = { ...raw } as ClientHiringMetadata;
    if (!Array.isArray(obj.saved_freelancer_ids)) {
      obj.saved_freelancer_ids = [];
    }
    return obj;
  }
  const trimmed = raw.trim();
  if (!trimmed) return { saved_freelancer_ids: [] };
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      if (!Array.isArray(parsed.saved_freelancer_ids)) {
        parsed.saved_freelancer_ids = [];
      }
      return parsed;
    }
  } catch {
    // Preserve legacy plain-text onboarding hiring_requirements instead of dropping it
    return { saved_freelancer_ids: [], hiring_summary: trimmed };
  }
  return { saved_freelancer_ids: [] };
}

export interface ProfileCompletionResult {
  score: number;
  filledCount: number;
  totalCount: number;
  isReady: boolean;
  missingFields: string[];
}

export function calculateClientProfileCompletion(
  profile: any,
  meta?: ClientHiringMetadata | string | object | null
): ProfileCompletionResult {
  const parsedMeta =
    meta && typeof meta === "object" && !("saved_freelancer_ids" in meta && Object.keys(meta).length === 1)
      ? (meta as ClientHiringMetadata)
      : parseHiringMetadata(profile?.hiring_requirements);

  const checks = [
    {
      key: "fullName",
      label: "Representative Full Name",
      isFilled: Boolean(
        profile?.full_name &&
        typeof profile.full_name === "string" &&
        profile.full_name.trim().length > 0
      ),
    },
    {
      key: "companyName",
      label: "Company Legal Name",
      isFilled: Boolean(
        profile?.company_name &&
        typeof profile.company_name === "string" &&
        profile.company_name.trim().length > 0
      ),
    },
    {
      key: "companyWebsite",
      label: "Official Website",
      isFilled: Boolean(
        profile?.company_website &&
        typeof profile.company_website === "string" &&
        profile.company_website.trim().length > 0
      ),
    },
    {
      key: "companyDescription",
      label: "Company Overview",
      isFilled: Boolean(
        profile?.company_description &&
        typeof profile.company_description === "string" &&
        profile.company_description.trim().length > 0
      ),
    },
    {
      key: "industry",
      label: "Primary Industry",
      isFilled: Boolean(
        profile?.industry &&
        typeof profile.industry === "string" &&
        profile.industry.trim().length > 0
      ),
    },
    {
      key: "country",
      label: "Country",
      isFilled: Boolean(
        profile?.country &&
        typeof profile.country === "string" &&
        profile.country.trim().length > 0
      ),
    },
    {
      key: "phone",
      label: "Phone Number",
      isFilled: Boolean(
        parsedMeta?.phone &&
        typeof parsedMeta.phone === "string" &&
        parsedMeta.phone.trim().length > 0
      ),
    },
    {
      key: "timezone",
      label: "Preferred Timezone",
      isFilled: Boolean(
        profile?.timezone &&
        typeof profile.timezone === "string" &&
        profile.timezone.trim().length > 0
      ),
    },
  ];

  const filledCount = checks.filter((c) => c.isFilled).length;
  const totalCount = checks.length;
  const score = Math.round((filledCount / totalCount) * 100);
  const missingFields = checks.filter((c) => !c.isFilled).map((c) => c.label);

  return {
    score,
    filledCount,
    totalCount,
    isReady: score >= 100,
    missingFields,
  };
}

