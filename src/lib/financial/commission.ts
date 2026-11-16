/**
 * Workora Platform Commission Engine
 * Flat 5% Platform Take-Rate across all contracts, milestones, and payouts
 */

import { SupportedCurrency, DEFAULT_CURRENCY } from "./types";
import { toMinorUnits, toMajorUnits } from "./currency";

export const WORKORA_COMMISSION_RATE = 0.05; // 5% Flat Platform Fee
export const FREELANCER_SHARE_RATE = 0.95;   // 95% Freelancer Net Take-Home

export interface CommissionCalculationResult {
  grossAmount: number;
  netFreelancerAmount: number;
  platformCommissionAmount: number;
  commissionRate: number;
  currency: SupportedCurrency;
  grossMinor: number;
  netFreelancerMinor: number;
  platformCommissionMinor: number;
}

/**
 * Calculates exact platform commission and freelancer net entitlement using integer minor units
 * to eliminate rounding drift across ledgers.
 */
export function calculatePlatformCommission(
  grossAmount: number,
  currency: SupportedCurrency = DEFAULT_CURRENCY
): CommissionCalculationResult {
  const gross = Math.max(0, Number(grossAmount) || 0);
  const grossMinor = toMinorUnits(gross, currency);

  // Calculate commission in minor units (paise/cents)
  const platformCommissionMinor = Math.round(grossMinor * WORKORA_COMMISSION_RATE);
  // Net freelancer minor is exactly gross minor minus commission minor
  const netFreelancerMinor = grossMinor - platformCommissionMinor;

  const platformCommissionAmount = toMajorUnits(platformCommissionMinor, currency);
  const netFreelancerAmount = toMajorUnits(netFreelancerMinor, currency);

  return {
    grossAmount: gross,
    netFreelancerAmount,
    platformCommissionAmount,
    commissionRate: WORKORA_COMMISSION_RATE,
    currency,
    grossMinor,
    netFreelancerMinor,
    platformCommissionMinor,
  };
}

