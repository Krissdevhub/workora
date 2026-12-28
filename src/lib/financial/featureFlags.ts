/**
 * Server-side wallet and payment gate.
 * Returns true ONLY when WALLET_ENABLED is explicitly set to "true".
 */
export function isWalletEnabled(): boolean {
  return process.env.WALLET_ENABLED === "true";
}

export const WALLET_DISABLED_ERROR =
  "Wallet top-up, escrow funding, coin transfers, and withdrawals are disabled during early access (WALLET_ENABLED=false).";
