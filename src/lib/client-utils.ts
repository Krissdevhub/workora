export interface ClientHiringMetadata {
  saved_freelancer_ids?: string[];
  phone?: string;
  state?: string;
  city?: string;
  address?: string;
  linkedin?: string;
  language?: string;
  contact_email?: string;
  date_format?: string;
  currency_preference?: string;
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
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) {
      if (!Array.isArray(parsed.saved_freelancer_ids)) {
        parsed.saved_freelancer_ids = [];
      }
      return parsed;
    }
  } catch {
    // If raw was a plain string, keep default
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

