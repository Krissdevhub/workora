export interface CurrencyDefinition {
  code: string;
  symbol: string;
  name: string;
  locale: string;
}

export const CURRENCIES: CurrencyDefinition[] = [
  { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US" },
  { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-IN" },
  { code: "EUR", symbol: "€", name: "Euro", locale: "en-IE" },
  { code: "GBP", symbol: "£", name: "British Pound", locale: "en-GB" },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar", locale: "en-US" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", locale: "en-US" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", locale: "en-US" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham", locale: "en-AE" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", locale: "ja-JP" },
];

/**
 * Standard Exchange Rates Benchmark against 1.0 USD
 * Updated regularly with reliable market data; serves as fallback when offline.
 */
export const DEFAULT_EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  INR: 86.85,  // 1 USD = 86.85 INR
  EUR: 0.925,  // 1 USD = 0.925 EUR
  GBP: 0.792,  // 1 USD = 0.792 GBP
  CAD: 1.405,  // 1 USD = 1.405 CAD
  AUD: 1.552,  // 1 USD = 1.552 AUD
  SGD: 1.345,  // 1 USD = 1.345 SGD
  AED: 3.6725, // 1 USD = 3.6725 AED
  JPY: 153.20, // 1 USD = 153.20 JPY
};

export function getCurrencyLocale(currency?: string): string {
  const code = (currency || "USD").toUpperCase();
  const match = CURRENCIES.find((c) => c.code === code);
  return match?.locale || (code === "INR" ? "en-IN" : "en-US");
}

export function getCurrencySymbol(currency?: string): string {
  const code = (currency || "USD").toUpperCase();
  const match = CURRENCIES.find((c) => c.code === code);
  if (match) return match.symbol;
  try {
    const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(0);
    return formatted.replace(/[0-9.,\s]/g, "");
  } catch {
    return code;
  }
}

/**
 * Central Currency Conversion Engine
 * Converts amount from original currency to target currency using exchange rates.
 */
export function convertCurrency(
  amount: number | string | null | undefined,
  fromCurrency: string = "USD",
  toCurrency: string = "USD",
  rates: Record<string, number> = DEFAULT_EXCHANGE_RATES
): number {
  const num = typeof amount === "string" ? parseFloat(amount) : Number(amount || 0);
  if (isNaN(num) || num === 0) return 0;

  const from = (fromCurrency || "USD").toUpperCase();
  const to = (toCurrency || "USD").toUpperCase();
  if (from === to) return num;

  const fromRate = rates[from] || DEFAULT_EXCHANGE_RATES[from] || 1.0;
  const toRate = rates[to] || DEFAULT_EXCHANGE_RATES[to] || 1.0;

  // Amount in USD base, then converted to target
  const inUSD = num / fromRate;
  return inUSD * toRate;
}

/**
 * Format large Indian amounts into clear Lakh / Crore terminology
 * e.g. 121590 -> ₹1.2 lakh
 */
export function formatLakhs(amount: number): string {
  const num = Math.abs(amount);
  if (num >= 10000000) {
    const cr = num / 10000000;
    const formatted = cr >= 10 ? Math.round(cr) : Number(cr.toFixed(1));
    return `₹${formatted} Cr`;
  }
  if (num >= 100000) {
    const lk = num / 100000;
    const formatted = lk >= 10 ? Math.round(lk) : Number(lk.toFixed(1));
    return `₹${formatted} lakh`;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface FormatCurrencyOptions {
  fromCurrency?: string;
  toCurrency?: string;
  rates?: Record<string, number>;
  notation?: "standard" | "lakh" | "compact";
  showOriginal?: boolean;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  showCode?: boolean;
  locale?: string;
}

/**
 * Global WEYVORA Currency Formatter with Conversion
 * Converts from original stored currency to target display currency.
 * e.g.:
 * - $1,400 USD -> INR: displays "₹1.2 lakh" (or "₹1,21,590" when standard notation requested)
 * - $1,400 USD -> USD: displays "$1,400"
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  currency: string = "USD",
  options?: FormatCurrencyOptions
): string {
  const rawNum = typeof amount === "string" ? parseFloat(amount) : Number(amount || 0);
  const targetCurr = (currency || options?.toCurrency || "USD").toUpperCase();
  const fromCurr = (options?.fromCurrency || "USD").toUpperCase();
  const rates = options?.rates || DEFAULT_EXCHANGE_RATES;

  if (isNaN(rawNum)) return `${getCurrencySymbol(targetCurr)}0`;

  // 1. Perform exchange rate conversion
  const converted = convertCurrency(rawNum, fromCurr, targetCurr, rates);

  // 2. Format according to target currency and notation
  let formattedMain = "";
  if (targetCurr === "INR") {
    if (options?.notation === "standard") {
      formattedMain = formatStandard(converted, "INR", options);
    } else if (options?.notation === "compact") {
      formattedMain = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        notation: "compact",
      }).format(converted);
    } else {
      // Default for INR when >= 100,000 is friendly lakh notation
      if (converted >= 100000) {
        formattedMain = formatLakhs(converted);
      } else {
        formattedMain = formatStandard(converted, "INR", options);
      }
    }
  } else {
    formattedMain = formatStandard(converted, targetCurr, options);
  }

  // 3. Optional transparent original currency reference
  if (options?.showOriginal && fromCurr !== targetCurr) {
    const originalFmt = formatStandard(rawNum, fromCurr, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    return `${formattedMain} (${originalFmt} ${fromCurr})`;
  }

  return formattedMain;
}

/**
 * Helper to format numbers with standard Intl.NumberFormat
 */
function formatStandard(
  num: number,
  currencyCode: string,
  options?: FormatCurrencyOptions
): string {
  const locale = options?.locale || getCurrencyLocale(currencyCode);
  const hasFractions = num % 1 !== 0;
  const minDigits =
    options?.minimumFractionDigits !== undefined
      ? options.minimumFractionDigits
      : hasFractions
      ? 2
      : 0;
  const maxDigits =
    options?.maximumFractionDigits !== undefined
      ? options.maximumFractionDigits
      : 2;

  try {
    const formatted = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: minDigits,
      maximumFractionDigits: maxDigits,
    }).format(num);

    if (options?.showCode) {
      return `${formatted} ${currencyCode}`;
    }
    return formatted;
  } catch {
    return `${getCurrencySymbol(currencyCode)}${num.toLocaleString()}`;
  }
}

/**
 * Format Project Budget Ranges with Automatic Currency Conversion
 * e.g. min 1500, max 3500 USD -> INR: displays "₹1.3–₹3 lakh"
 * e.g. min 1500, max 3500 USD -> USD: displays "$1,500 – $3,500"
 */
export function formatBudgetRange(
  min: number | string | null | undefined,
  max: number | string | null | undefined,
  fromCurrency: string = "USD",
  toCurrency: string = "USD",
  rates: Record<string, number> = DEFAULT_EXCHANGE_RATES,
  options?: { showOriginal?: boolean }
): string {
  const from = (fromCurrency || "USD").toUpperCase();
  const to = (toCurrency || "USD").toUpperCase();

  const numMin = min !== null && min !== undefined ? Number(min) : null;
  const numMax = max !== null && max !== undefined ? Number(max) : null;

  if (!numMin && !numMax) return "Negotiable";

  const convertedMin = numMin ? convertCurrency(numMin, from, to, rates) : null;
  const convertedMax = numMax ? convertCurrency(numMax, from, to, rates) : null;

  let result = "";

  if (to === "INR") {
    if (convertedMin && convertedMax) {
      if (convertedMin >= 100000 && convertedMax >= 100000) {
        const minLk = Number((convertedMin / 100000).toFixed(1));
        const maxLk = Number((convertedMax / 100000).toFixed(1));
        result = `₹${minLk}–₹${maxLk} lakh`;
      } else {
        result = `${formatStandard(convertedMin, "INR")} – ${formatStandard(convertedMax, "INR")}`;
      }
    } else if (convertedMin) {
      result = convertedMin >= 100000
        ? `From ₹${Number((convertedMin / 100000).toFixed(1))} lakh`
        : `From ${formatStandard(convertedMin, "INR")}`;
    } else if (convertedMax) {
      result = convertedMax >= 100000
        ? `Up to ₹${Number((convertedMax / 100000).toFixed(1))} lakh`
        : `Up to ${formatStandard(convertedMax, "INR")}`;
    }
  } else {
    if (convertedMin && convertedMax) {
      result = `${formatStandard(convertedMin, to)} – ${formatStandard(convertedMax, to)}`;
    } else if (convertedMin) {
      result = `From ${formatStandard(convertedMin, to)}`;
    } else if (convertedMax) {
      result = `Up to ${formatStandard(convertedMax, to)}`;
    }
  }

  if (options?.showOriginal && from !== to && numMin && numMax) {
    result += ` (${formatStandard(numMin, from)} – ${formatStandard(numMax, from)} ${from})`;
  }

  return result || "Negotiable";
}
