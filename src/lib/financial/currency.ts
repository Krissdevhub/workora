/**
 * Workora Financial Currency & Minor Units Engine
 * Handles precise integer minor unit conversions (paise/cents) to prevent floating-point inaccuracies
 */

import { SupportedCurrency, SUPPORTED_CURRENCIES, DEFAULT_CURRENCY } from "./types";

/**
 * Converts major currency amount to integer minor units (e.g. ₹150.50 -> 15050 paise)
 */
export function toMinorUnits(amount: number, currency: SupportedCurrency = DEFAULT_CURRENCY): number {
  const meta = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
  return Math.round(Number(amount) * meta.minorUnits);
}

/**
 * Converts integer minor units back to decimal major currency (e.g. 15050 paise -> ₹150.50)
 */
export function toMajorUnits(minorAmount: number, currency: SupportedCurrency = DEFAULT_CURRENCY): number {
  const meta = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
  return Number((Number(minorAmount) / meta.minorUnits).toFixed(2));
}

/**
 * Formats currency amount with symbol and locale (e.g. ₹1,500.00 or $1,500.00)
 */
export function formatFinancialAmount(
  amount: number,
  currency: SupportedCurrency = DEFAULT_CURRENCY,
  showCode: boolean = false
): string {
  const num = Number(amount) || 0;
  const meta = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];

  const formatted = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);

  if (showCode) {
    return `${meta.symbol}${formatted} ${currency}`;
  }
  return `${meta.symbol}${formatted}`;
}

/**
 * Validates whether two amounts match in minor units
 */
export function areAmountsEqualMinor(
  amountA: number,
  amountB: number,
  currency: SupportedCurrency = DEFAULT_CURRENCY
): boolean {
  return toMinorUnits(amountA, currency) === toMinorUnits(amountB, currency);
}

/**
 * Parses and verifies supported currency string
 */
export function validateCurrency(currencyStr?: string | null): SupportedCurrency {
  if (!currencyStr) return DEFAULT_CURRENCY;
  const upper = currencyStr.toUpperCase().trim() as SupportedCurrency;
  if (SUPPORTED_CURRENCIES[upper]) {
    return upper;
  }
  return DEFAULT_CURRENCY;
}

/**
 * Checks minimum withdrawal limit for given currency
 */
export function getMinimumWithdrawal(currency: SupportedCurrency = DEFAULT_CURRENCY): number {
  const meta = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
  return meta.minWithdrawal;
}

