/**
 * Workora Platform Commission Engine
 * Flat 5% Platform Take-Rate across all contracts, milestones, and payouts
 */

import {
  SupportedCurrency,
  DEFAULT_CURRENCY,
  DepositFeeCalculationResult,
} from "./types";
import { toMinorUnits, toMajorUnits } from "./currency";
import { createAdminClient } from "@/lib/supabase/server";

export const DEFAULT_PLATFORM_COMMISSION_RATE = 0.05; // 5% Flat Platform Fee
export const WORKORA_COMMISSION_RATE = 0.05; // Backward-compatibility alias
export const FREELANCER_SHARE_RATE = 0.95; // 95% Freelancer Net Take-Home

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
  currency: SupportedCurrency = DEFAULT_CURRENCY,
  commissionRate: number = DEFAULT_PLATFORM_COMMISSION_RATE
): CommissionCalculationResult {
  const gross = Math.max(0, Number(grossAmount) || 0);
  const grossMinor = toMinorUnits(gross, currency);

  // Calculate commission in minor units (paise/cents)
  const platformCommissionMinor = Math.round(grossMinor * commissionRate);
  // Net freelancer minor is exactly gross minor minus commission minor
  const netFreelancerMinor = grossMinor - platformCommissionMinor;

  const platformCommissionAmount = toMajorUnits(platformCommissionMinor, currency);
  const netFreelancerAmount = toMajorUnits(netFreelancerMinor, currency);

  return {
    grossAmount: gross,
    netFreelancerAmount,
    platformCommissionAmount,
    commissionRate,
    currency,
    grossMinor,
    netFreelancerMinor,
    platformCommissionMinor,
  };
}

/**
 * Calculates deposit platform fee and net wallet credit using integer minor units (paise).
 * Formula:
 * platform_fee = payment_amount * feePercentage%
 * wallet_credit = payment_amount - platform_fee
 * Example:
 * ₹1,000 payment -> ₹50 fee -> ₹950 credit
 * ₹500 payment -> ₹25 fee -> ₹475 credit
 */
export function calculateDepositFee(
  paymentAmount: number,
  feePercentage: number = 5.0,
  currency: SupportedCurrency = DEFAULT_CURRENCY
): DepositFeeCalculationResult {
  const payment = Math.max(0, Number(paymentAmount) || 0);
  const paymentAmountMinor = toMinorUnits(payment, currency);
  const rate = Math.max(0, Number(feePercentage) || 0) / 100;

  // Integer minor unit calculation (paise/cents)
  const platformFeeMinor = Math.round(paymentAmountMinor * rate);
  const netWalletCreditMinor = paymentAmountMinor - platformFeeMinor;

  const platformFee = toMajorUnits(platformFeeMinor, currency);
  const netWalletCredit = toMajorUnits(netWalletCreditMinor, currency);

  return {
    paymentAmount: payment,
    platformFee,
    netWalletCredit,
    feePercentage,
    currency,
    paymentAmountMinor,
    platformFeeMinor,
    netWalletCreditMinor,
    isBalanced: paymentAmountMinor === (platformFeeMinor + netWalletCreditMinor),
  };
}

/**
 * Retrieves configured deposit fee percentage from platform settings with 5.0% fallback
 */
export async function getConfiguredDepositFeePercentage(): Promise<number> {
  try {
    const adminClient = (await createAdminClient()) as any;
    const { data } = await adminClient
      .from("platform_settings")
      .select("value, value_json")
      .eq("key", "financial:deposit_fee_percentage")
      .maybeSingle();

    if (data?.value) {
      const parsed = parseFloat(data.value);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // ignore
  }
  return 5.0; // 5% default
}

/**
 * Retrieves configured deposit fee refund policy from platform settings with false fallback
 * false = fee is retained in platform revenue upon top-up cancellation
 * true = fee is also refunded to client
 */
export async function getConfiguredDepositFeeRefundPolicy(): Promise<boolean> {
  try {
    const adminClient = (await createAdminClient()) as any;
    const { data } = await adminClient
      .from("platform_settings")
      .select("value, value_json")
      .eq("key", "financial:deposit_fee_refundable")
      .maybeSingle();

    if (data?.value) {
      return data.value === "true" || data.value === "1";
    }
  } catch {
    // ignore
  }
  return false;
}

