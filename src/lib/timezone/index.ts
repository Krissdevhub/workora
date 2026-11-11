/**
 * Workora IANA Timezone & Geolocation Resolution Service
 * 
 * Provides canonical IANA timezones, search indexing, offset calculations,
 * and mapping between geographical locations (coordinates / location names) and IANA timezones.
 */

export interface TimezoneOption {
  iana: string;
  label: string;
  city: string;
  country: string;
  offset: string;
  rawOffsetMinutes: number;
  abbreviation: string;
  searchKeywords: string[];
}

// Canonical curated list of major global timezones with rich regional and state keywords
const PRIMARY_TIMEZONES: Array<{
  iana: string;
  city: string;
  country: string;
  abbreviation: string;
  keywords: string[];
}> = [
  // India & South Asia
  {
    iana: "Asia/Kolkata",
    city: "Kolkata, Mumbai, New Delhi, Bengaluru",
    country: "India",
    abbreviation: "IST",
    keywords: [
      "india", "ist", "kolkata", "calcutta", "delhi", "new delhi", "mumbai", "bombay",
      "bangalore", "bengaluru", "hyderabad", "chennai", "madras", "madhya pradesh",
      "bhopal", "indore", "uttar pradesh", "lucknow", "maharashtra", "pune", "gujarat",
      "ahmedabad", "rajasthan", "jaipur", "punjab", "haryana", "karnataka", "tamil nadu",
      "kerala", "west bengal", "bihar", "odisha", "gmt+5:30", "utc+5:30"
    ],
  },
  {
    iana: "Asia/Colombo",
    city: "Colombo",
    country: "Sri Lanka",
    abbreviation: "IST",
    keywords: ["sri lanka", "colombo", "gmt+5:30", "utc+5:30"],
  },
  {
    iana: "Asia/Kathmandu",
    city: "Kathmandu",
    country: "Nepal",
    abbreviation: "NPT",
    keywords: ["nepal", "kathmandu", "gmt+5:45", "utc+5:45"],
  },
  {
    iana: "Asia/Dhaka",
    city: "Dhaka",
    country: "Bangladesh",
    abbreviation: "BST",
    keywords: ["bangladesh", "dhaka", "gmt+6", "utc+6"],
  },
  {
    iana: "Asia/Karachi",
    city: "Karachi, Islamabad, Lahore",
    country: "Pakistan",
    abbreviation: "PKT",
    keywords: ["pakistan", "karachi", "lahore", "islamabad", "gmt+5", "utc+5"],
  },

  // Europe
  {
    iana: "Europe/Berlin",
    city: "Berlin, Frankfurt, Munich, Hamburg",
    country: "Germany",
    abbreviation: "CET",
    keywords: [
      "germany", "deutschland", "berlin", "frankfurt", "munich", "münchen", "hamburg",
      "cologne", "köln", "stuttgart", "düsseldorf", "bavaria", "bayern", "cet", "cest",
      "gmt+1", "utc+1"
    ],
  },
  {
    iana: "Europe/London",
    city: "London, Manchester, Edinburgh",
    country: "United Kingdom",
    abbreviation: "GMT/BST",
    keywords: [
      "united kingdom", "uk", "great britain", "england", "scotland", "wales", "london",
      "manchester", "birmingham", "edinburgh", "glasgow", "gmt", "bst", "utc+0"
    ],
  },
  {
    iana: "Europe/Paris",
    city: "Paris, Lyon, Marseille",
    country: "France",
    abbreviation: "CET",
    keywords: ["france", "paris", "lyon", "marseille", "cet", "cest", "utc+1"],
  },
  {
    iana: "Europe/Amsterdam",
    city: "Amsterdam, Rotterdam",
    country: "Netherlands",
    abbreviation: "CET",
    keywords: ["netherlands", "holland", "amsterdam", "rotterdam", "the hague", "cet", "utc+1"],
  },
  {
    iana: "Europe/Madrid",
    city: "Madrid, Barcelona",
    country: "Spain",
    abbreviation: "CET",
    keywords: ["spain", "madrid", "barcelona", "valencia", "seville", "cet", "utc+1"],
  },
  {
    iana: "Europe/Rome",
    city: "Rome, Milan",
    country: "Italy",
    abbreviation: "CET",
    keywords: ["italy", "italia", "rome", "roma", "milan", "milano", "cet", "utc+1"],
  },
  {
    iana: "Europe/Zurich",
    city: "Zurich, Geneva",
    country: "Switzerland",
    abbreviation: "CET",
    keywords: ["switzerland", "zurich", "geneva", "basel", "bern", "cet", "utc+1"],
  },
  {
    iana: "Europe/Stockholm",
    city: "Stockholm, Gothenburg",
    country: "Sweden",
    abbreviation: "CET",
    keywords: ["sweden", "stockholm", "gothenburg", "cet", "utc+1"],
  },
  {
    iana: "Europe/Dublin",
    city: "Dublin",
    country: "Ireland",
    abbreviation: "GMT/IST",
    keywords: ["ireland", "dublin", "cork", "gmt", "utc+0"],
  },
  {
    iana: "Europe/Athens",
    city: "Athens",
    country: "Greece",
    abbreviation: "EET",
    keywords: ["greece", "athens", "eet", "utc+2"],
  },
  {
    iana: "Europe/Warsaw",
    city: "Warsaw, Krakow",
    country: "Poland",
    abbreviation: "CET",
    keywords: ["poland", "warsaw", "krakow", "cet", "utc+1"],
  },

  // North America
  {
    iana: "America/New_York",
    city: "New York, Boston, Miami, Atlanta, DC",
    country: "United States",
    abbreviation: "EST/EDT",
    keywords: [
      "united states", "usa", "us", "eastern", "est", "edt", "new york", "ny", "nyc",
      "boston", "massachusetts", "florida", "miami", "orlando", "georgia", "atlanta",
      "washington dc", "virginia", "pennsylvania", "philadelphia", "carolina", "gmt-5", "utc-5"
    ],
  },
  {
    iana: "America/Chicago",
    city: "Chicago, Dallas, Houston, Austin",
    country: "United States",
    abbreviation: "CST/CDT",
    keywords: [
      "united states", "usa", "us", "central", "cst", "cdt", "illinois", "chicago",
      "texas", "dallas", "houston", "austin", "san antonio", "minnesota", "minneapolis",
      "missouri", "wisconsin", "tennessee", "nashville", "gmt-6", "utc-6"
    ],
  },
  {
    iana: "America/Denver",
    city: "Denver, Salt Lake City, Phoenix",
    country: "United States",
    abbreviation: "MST/MDT",
    keywords: [
      "united states", "usa", "us", "mountain", "mst", "mdt", "colorado", "denver",
      "utah", "salt lake city", "new mexico", "albuquerque", "gmt-7", "utc-7"
    ],
  },
  {
    iana: "America/Phoenix",
    city: "Phoenix, Tucson",
    country: "United States",
    abbreviation: "MST",
    keywords: ["united states", "usa", "us", "arizona", "phoenix", "tucson", "mst", "gmt-7", "utc-7"],
  },
  {
    iana: "America/Los_Angeles",
    city: "Los Angeles, San Francisco, Seattle",
    country: "United States",
    abbreviation: "PST/PDT",
    keywords: [
      "united states", "usa", "us", "pacific", "pst", "pdt", "california", "ca",
      "los angeles", "san francisco", "sf", "silicon valley", "san diego", "san jose",
      "washington", "seattle", "oregon", "portland", "nevada", "las vegas", "gmt-8", "utc-8"
    ],
  },
  {
    iana: "America/Anchorage",
    city: "Anchorage",
    country: "United States",
    abbreviation: "AKST/AKDT",
    keywords: ["united states", "usa", "us", "alaska", "anchorage", "gmt-9", "utc-9"],
  },
  {
    iana: "Pacific/Honolulu",
    city: "Honolulu",
    country: "United States",
    abbreviation: "HST",
    keywords: ["united states", "usa", "us", "hawaii", "honolulu", "gmt-10", "utc-10"],
  },
  {
    iana: "America/Toronto",
    city: "Toronto, Ottawa, Montreal",
    country: "Canada",
    abbreviation: "EST/EDT",
    keywords: ["canada", "ontario", "toronto", "ottawa", "quebec", "montreal", "est", "utc-5"],
  },
  {
    iana: "America/Vancouver",
    city: "Vancouver, Victoria",
    country: "Canada",
    abbreviation: "PST/PDT",
    keywords: ["canada", "british columbia", "bc", "vancouver", "victoria", "pst", "utc-8"],
  },
  {
    iana: "America/Mexico_City",
    city: "Mexico City, Guadalajara",
    country: "Mexico",
    abbreviation: "CST",
    keywords: ["mexico", "mexico city", "guadalajara", "monterrey", "cst", "utc-6"],
  },
  {
    iana: "America/Sao_Paulo",
    city: "São Paulo, Rio de Janeiro",
    country: "Brazil",
    abbreviation: "BRT",
    keywords: ["brazil", "brasil", "sao paulo", "são paulo", "rio de janeiro", "brt", "utc-3"],
  },
  {
    iana: "America/Buenos_Aires",
    city: "Buenos Aires",
    country: "Argentina",
    abbreviation: "ART",
    keywords: ["argentina", "buenos aires", "art", "utc-3"],
  },

  // Asia Pacific
  {
    iana: "Asia/Dubai",
    city: "Dubai, Abu Dhabi",
    country: "United Arab Emirates",
    abbreviation: "GST",
    keywords: ["united arab emirates", "uae", "dubai", "abu dhabi", "sharjah", "gst", "gmt+4", "utc+4"],
  },
  {
    iana: "Asia/Riyadh",
    city: "Riyadh, Jeddah",
    country: "Saudi Arabia",
    abbreviation: "AST",
    keywords: ["saudi arabia", "riyadh", "jeddah", "ast", "utc+3"],
  },
  {
    iana: "Asia/Singapore",
    city: "Singapore",
    country: "Singapore",
    abbreviation: "SGT",
    keywords: ["singapore", "sg", "sgt", "gmt+8", "utc+8"],
  },
  {
    iana: "Asia/Tokyo",
    city: "Tokyo, Osaka, Kyoto",
    country: "Japan",
    abbreviation: "JST",
    keywords: ["japan", "nippon", "tokyo", "osaka", "kyoto", "yokohama", "jst", "gmt+9", "utc+9"],
  },
  {
    iana: "Asia/Hong_Kong",
    city: "Hong Kong",
    country: "Hong Kong",
    abbreviation: "HKT",
    keywords: ["hong kong", "hk", "hkt", "gmt+8", "utc+8"],
  },
  {
    iana: "Asia/Shanghai",
    city: "Shanghai, Beijing, Shenzhen",
    country: "China",
    abbreviation: "CST",
    keywords: ["china", "beijing", "shanghai", "shenzhen", "guangzhou", "cst", "utc+8"],
  },
  {
    iana: "Asia/Seoul",
    city: "Seoul, Busan",
    country: "South Korea",
    abbreviation: "KST",
    keywords: ["south korea", "korea", "seoul", "busan", "kst", "utc+9"],
  },
  {
    iana: "Asia/Bangkok",
    city: "Bangkok",
    country: "Thailand",
    abbreviation: "ICT",
    keywords: ["thailand", "bangkok", "ict", "utc+7"],
  },
  {
    iana: "Asia/Jakarta",
    city: "Jakarta",
    country: "Indonesia",
    abbreviation: "WIB",
    keywords: ["indonesia", "jakarta", "wib", "utc+7"],
  },
  {
    iana: "Asia/Manila",
    city: "Manila",
    country: "Philippines",
    abbreviation: "PHT",
    keywords: ["philippines", "manila", "pht", "utc+8"],
  },
  {
    iana: "Asia/Kuala_Lumpur",
    city: "Kuala Lumpur",
    country: "Malaysia",
    abbreviation: "MYT",
    keywords: ["malaysia", "kuala lumpur", "myt", "utc+8"],
  },

  // Australia & Oceania
  {
    iana: "Australia/Sydney",
    city: "Sydney, Canberra",
    country: "Australia",
    abbreviation: "AEST/AEDT",
    keywords: ["australia", "nsw", "new south wales", "sydney", "canberra", "act", "aest", "aedt", "utc+10", "utc+11"],
  },
  {
    iana: "Australia/Melbourne",
    city: "Melbourne",
    country: "Australia",
    abbreviation: "AEST/AEDT",
    keywords: ["australia", "victoria", "vic", "melbourne", "aest", "aedt", "utc+10"],
  },
  {
    iana: "Australia/Brisbane",
    city: "Brisbane, Gold Coast",
    country: "Australia",
    abbreviation: "AEST",
    keywords: ["australia", "queensland", "qld", "brisbane", "gold coast", "aest", "utc+10"],
  },
  {
    iana: "Australia/Adelaide",
    city: "Adelaide",
    country: "Australia",
    abbreviation: "ACST/ACDT",
    keywords: ["australia", "south australia", "adelaide", "acst", "utc+9:30"],
  },
  {
    iana: "Australia/Perth",
    city: "Perth",
    country: "Australia",
    abbreviation: "AWST",
    keywords: ["australia", "western australia", "wa", "perth", "awst", "utc+8"],
  },
  {
    iana: "Pacific/Auckland",
    city: "Auckland, Wellington",
    country: "New Zealand",
    abbreviation: "NZST/NZDT",
    keywords: ["new zealand", "nz", "auckland", "wellington", "christchurch", "nzst", "utc+12"],
  },

  // Africa
  {
    iana: "Africa/Cairo",
    city: "Cairo, Alexandria",
    country: "Egypt",
    abbreviation: "EET",
    keywords: ["egypt", "cairo", "alexandria", "eet", "utc+2"],
  },
  {
    iana: "Africa/Johannesburg",
    city: "Johannesburg, Cape Town",
    country: "South Africa",
    abbreviation: "SAST",
    keywords: ["south africa", "johannesburg", "cape town", "durban", "sast", "utc+2"],
  },
  {
    iana: "Africa/Lagos",
    city: "Lagos, Abuja",
    country: "Nigeria",
    abbreviation: "WAT",
    keywords: ["nigeria", "lagos", "abuja", "wat", "utc+1"],
  },
  {
    iana: "Africa/Nairobi",
    city: "Nairobi",
    country: "Kenya",
    abbreviation: "EAT",
    keywords: ["kenya", "nairobi", "eat", "utc+3"],
  },

  // Universal Reference
  {
    iana: "UTC",
    city: "Universal Coordinated Time",
    country: "Global Standard",
    abbreviation: "UTC",
    keywords: ["utc", "gmt", "universal", "coordinated", "zulu", "0", "+0", "+00:00"],
  },
];

/**
 * Calculates current UTC offset string and numeric minutes for any IANA timezone
 */
export function getTimezoneOffsetDetails(iana: string): { offset: string; rawMinutes: number } {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: iana,
      timeZoneName: "shortOffset",
    });
    const parts = formatter.formatToParts(now);
    const tzPart = parts.find((p) => p.type === "timeZoneName")?.value || "";

    // Parse offset string e.g. "GMT+5:30", "GMT-5", "GMT"
    const match = tzPart.match(/GMT([+-])(\d+)(?::(\d+))?/);
    if (!match) {
      return { offset: "+00:00", rawMinutes: 0 };
    }

    const sign = match[1];
    const hours = parseInt(match[2], 10);
    const minutes = match[3] ? parseInt(match[3], 10) : 0;
    const totalMinutes = (hours * 60 + minutes) * (sign === "-" ? -1 : 1);
    const formattedOffset = `${sign}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;

    return { offset: formattedOffset, rawMinutes: totalMinutes };
  } catch {
    return { offset: "+00:00", rawMinutes: 0 };
  }
}

/**
 * Builds the complete searchable list of timezone options
 */
export function getAllTimezoneOptions(): TimezoneOption[] {
  const primaryIanas = new Set(PRIMARY_TIMEZONES.map((p) => p.iana));
  const options: TimezoneOption[] = [];

  // 1. Process curated primary timezones first
  for (const item of PRIMARY_TIMEZONES) {
    const { offset, rawMinutes } = getTimezoneOffsetDetails(item.iana);
    const label = `${item.iana} (${item.abbreviation}, UTC${offset})`;
    options.push({
      iana: item.iana,
      label,
      city: item.city,
      country: item.country,
      offset: `UTC${offset}`,
      rawOffsetMinutes: rawMinutes,
      abbreviation: item.abbreviation,
      searchKeywords: [
        item.iana.toLowerCase(),
        item.city.toLowerCase(),
        item.country.toLowerCase(),
        item.abbreviation.toLowerCase(),
        offset.toLowerCase(),
        `utc${offset.toLowerCase()}`,
        `gmt${offset.toLowerCase()}`,
        ...item.keywords.map((k) => k.toLowerCase()),
      ],
    });
  }

  // 2. Add any other supported IANA values from the environment not in primary list
  if (typeof Intl !== "undefined" && typeof (Intl as any).supportedValuesOf === "function") {
    try {
      const allSupported: string[] = (Intl as any).supportedValuesOf("timeZone");
      for (const iana of allSupported) {
        if (primaryIanas.has(iana)) continue;
        const { offset, rawMinutes } = getTimezoneOffsetDetails(iana);
        const parts = iana.split("/");
        const region = parts[0] || "";
        const city = parts.slice(1).join(" ").replace(/_/g, " ") || region;
        const label = `${iana} (UTC${offset})`;

        options.push({
          iana,
          label,
          city,
          country: region,
          offset: `UTC${offset}`,
          rawOffsetMinutes: rawMinutes,
          abbreviation: "UTC",
          searchKeywords: [
            iana.toLowerCase(),
            city.toLowerCase(),
            region.toLowerCase(),
            offset.toLowerCase(),
            `utc${offset.toLowerCase()}`,
            `gmt${offset.toLowerCase()}`,
          ],
        });
      }
    } catch {
      // supportedValuesOf fallback
    }
  }

  return options;
}

/**
 * Normalizes legacy strings to standard IANA timezone codes
 * e.g. "UTC+5:30 (IST / New Delhi)" -> "Asia/Kolkata"
 * e.g. "UTC-5 (Eastern Time)" -> "America/New_York"
 */
export function normalizeToIanaTimezone(input?: string | null): string {
  if (!input || typeof input !== "string") return "UTC";
  const trimmed = input.trim();
  if (!trimmed) return "UTC";

  // Check if it's already a valid IANA code
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return trimmed;
  } catch {
    // Not directly an IANA code, map legacy strings
  }

  const lower = trimmed.toLowerCase();

  // Legacy Workora strings
  if (lower.includes("new delhi") || lower.includes("ist") || lower.includes("kolkata") || lower.includes("+5:30")) {
    return "Asia/Kolkata";
  }
  if (lower.includes("eastern time") || lower.includes("utc-5") || lower.includes("new york") || lower.includes("est")) {
    return "America/New_York";
  }
  if (lower.includes("pacific time") || lower.includes("utc-8") || lower.includes("los angeles") || lower.includes("pst")) {
    return "America/Los_Angeles";
  }
  if (lower.includes("central time") || lower.includes("chicago") || lower.includes("cst")) {
    return "America/Chicago";
  }
  if (lower.includes("mountain time") || lower.includes("denver") || lower.includes("mst")) {
    return "America/Denver";
  }
  if (lower.includes("london") || lower.includes("gmt") || lower.includes("utc+0")) {
    return "Europe/London";
  }
  if (lower.includes("berlin") || lower.includes("cet") || lower.includes("utc+1")) {
    return "Europe/Berlin";
  }
  if (lower.includes("tokyo") || lower.includes("jst") || lower.includes("utc+9")) {
    return "Asia/Tokyo";
  }
  if (lower.includes("singapore") || lower.includes("sgt") || lower.includes("utc+8")) {
    return "Asia/Singapore";
  }
  if (lower.includes("sydney") || lower.includes("aest") || lower.includes("utc+10")) {
    return "Australia/Sydney";
  }
  if (lower.includes("dubai") || lower.includes("gst") || lower.includes("utc+4")) {
    return "Asia/Dubai";
  }

  return "UTC";
}

/**
 * Reverse coordinate mapping: resolves geographical coordinates to approximate location and IANA timezone
 */
export function resolveLocationFromCoordinates(
  lat: number,
  lon: number
): { approxLocation: string; country: string; timezone: string } {
  // India (lat 6.0 to 38.0, lon 68.0 to 98.0)
  if (lat >= 6.0 && lat <= 38.0 && lon >= 68.0 && lon <= 98.0) {
    // Madhya Pradesh bounding box: lat ~ 21.0 to 26.8, lon ~ 74.0 to 82.8
    if (lat >= 21.0 && lat <= 26.8 && lon >= 74.0 && lon <= 82.8) {
      return {
        approxLocation: "Madhya Pradesh, India",
        country: "India",
        timezone: "Asia/Kolkata",
      };
    }
    // Maharashtra
    if (lat >= 15.6 && lat <= 22.0 && lon >= 72.5 && lon <= 80.9) {
      return {
        approxLocation: "Maharashtra, India",
        country: "India",
        timezone: "Asia/Kolkata",
      };
    }
    // Delhi / NCR
    if (lat >= 28.3 && lat <= 28.9 && lon >= 76.8 && lon <= 77.4) {
      return {
        approxLocation: "Delhi NCR, India",
        country: "India",
        timezone: "Asia/Kolkata",
      };
    }
    // Karnataka
    if (lat >= 11.5 && lat <= 18.5 && lon >= 74.0 && lon <= 78.6) {
      return {
        approxLocation: "Karnataka, India",
        country: "India",
        timezone: "Asia/Kolkata",
      };
    }
    return {
      approxLocation: "India",
      country: "India",
      timezone: "Asia/Kolkata",
    };
  }

  // Germany (lat 47.0 to 55.1, lon 5.8 to 15.1)
  if (lat >= 47.0 && lat <= 55.1 && lon >= 5.8 && lon <= 15.1) {
    // Berlin area: lat ~ 52.3 to 52.7, lon ~ 13.0 to 13.8
    if (lat >= 52.2 && lat <= 52.7 && lon >= 13.0 && lon <= 13.8) {
      return {
        approxLocation: "Berlin, Germany",
        country: "Germany",
        timezone: "Europe/Berlin",
      };
    }
    // Bavaria / Munich
    if (lat >= 47.2 && lat <= 50.6 && lon >= 8.9 && lon <= 13.9) {
      return {
        approxLocation: "Bavaria, Germany",
        country: "Germany",
        timezone: "Europe/Berlin",
      };
    }
    return {
      approxLocation: "Germany",
      country: "Germany",
      timezone: "Europe/Berlin",
    };
  }

  // United Kingdom (lat 49.8 to 60.9, lon -8.2 to 1.8)
  if (lat >= 49.8 && lat <= 60.9 && lon >= -8.2 && lon <= 1.8) {
    if (lat >= 51.2 && lat <= 51.7 && lon >= -0.5 && lon <= 0.3) {
      return {
        approxLocation: "London, United Kingdom",
        country: "United Kingdom",
        timezone: "Europe/London",
      };
    }
    return {
      approxLocation: "United Kingdom",
      country: "United Kingdom",
      timezone: "Europe/London",
    };
  }

  // France
  if (lat >= 42.0 && lat <= 51.1 && lon >= -4.8 && lon <= 9.6) {
    return {
      approxLocation: "France",
      country: "France",
      timezone: "Europe/Paris",
    };
  }

  // United States & Canada
  if (lat >= 24.5 && lat <= 49.5 && lon >= -125.0 && lon <= -66.5) {
    // US Eastern
    if (lon >= -85.0) {
      return {
        approxLocation: "Eastern United States",
        country: "United States",
        timezone: "America/New_York",
      };
    }
    // US Central
    if (lon >= -104.0) {
      return {
        approxLocation: "Central United States",
        country: "United States",
        timezone: "America/Chicago",
      };
    }
    // US Mountain
    if (lon >= -114.0) {
      return {
        approxLocation: "Mountain United States",
        country: "United States",
        timezone: "America/Denver",
      };
    }
    // US Pacific
    return {
      approxLocation: "Pacific United States",
      country: "United States",
      timezone: "America/Los_Angeles",
    };
  }

  // Japan
  if (lat >= 30.0 && lat <= 46.0 && lon >= 128.0 && lon <= 146.0) {
    return {
      approxLocation: "Japan",
      country: "Japan",
      timezone: "Asia/Tokyo",
    };
  }

  // Singapore
  if (lat >= 1.1 && lat <= 1.5 && lon >= 103.5 && lon <= 104.1) {
    return {
      approxLocation: "Singapore",
      country: "Singapore",
      timezone: "Asia/Singapore",
    };
  }

  // UAE
  if (lat >= 22.0 && lat <= 26.5 && lon >= 51.0 && lon <= 56.5) {
    return {
      approxLocation: "United Arab Emirates",
      country: "United Arab Emirates",
      timezone: "Asia/Dubai",
    };
  }

  // Australia
  if (lat >= -44.0 && lat <= -10.0 && lon >= 112.0 && lon <= 154.0) {
    if (lon >= 140.0) {
      return {
        approxLocation: "Eastern Australia",
        country: "Australia",
        timezone: "Australia/Sydney",
      };
    }
    if (lon >= 129.0) {
      return {
        approxLocation: "South Australia",
        country: "Australia",
        timezone: "Australia/Adelaide",
      };
    }
    return {
      approxLocation: "Western Australia",
      country: "Australia",
      timezone: "Australia/Perth",
    };
  }

  return {
    approxLocation: "Global Location",
    country: "Global",
    timezone: "UTC",
  };
}

/**
 * Maps a recognized IANA timezone or city/state name back to an approximate human-readable location
 */
export function getApproxLocationFromTimezone(iana: string): { approxLocation: string; country: string } {
  const norm = normalizeToIanaTimezone(iana);
  const found = PRIMARY_TIMEZONES.find((p) => p.iana === norm);
  if (found) {
    return {
      approxLocation: `${found.city.split(",")[0]}, ${found.country}`,
      country: found.country,
    };
  }

  const parts = norm.split("/");
  const region = parts[0] || "Global";
  const city = (parts[1] || "").replace(/_/g, " ");

  return {
    approxLocation: city ? `${city}, ${region}` : region,
    country: region,
  };
}

