/**
 * WEYVORA Wallet Service
 * Multi-Currency Client and Freelancer Wallet Management with Full Ledger Synchronization
 */

import { createAdminClient } from "@/lib/supabase/server";
import {
  WalletRecord,
  SupportedCurrency,
  DEFAULT_CURRENCY,
} from "./types";
import { executeLedgerTransaction } from "./ledger";
import { fetchCompletedMilestoneFundingTxs } from "./paymentOrdersStore";
import { isWalletEnabled, WALLET_DISABLED_ERROR } from "./featureFlags";

/**
 * Retrieves or initializes an active wallet for a user
 */
export async function getOrCreateWallet(
  userId: string,
  walletType: "client" | "freelancer" | "platform",
  currency: SupportedCurrency = DEFAULT_CURRENCY
): Promise<WalletRecord> {
  const adminClient = (await createAdminClient()) as any;

  // 1. Attempt to fetch from wallets table
  try {
    const { data: existingWallet, error } = await adminClient
      .from("wallets")
      .select("*")
      .eq("user_id", userId)
      .eq("wallet_type", walletType)
      .eq("currency", currency)
      .maybeSingle();

    if (!error && existingWallet) {
      return {
        id: existingWallet.id,
        userId: existingWallet.user_id,
        walletType: existingWallet.wallet_type,
        currency: existingWallet.currency,
        availableBalance: Number(existingWallet.available_balance || 0),
        reservedBalance: Number(existingWallet.reserved_balance || 0),
        pendingBalance: Number(existingWallet.pending_balance || 0),
        totalDeposited: Number(existingWallet.total_deposited || 0),
        totalWithdrawn: Number(existingWallet.total_withdrawn || 0),
        totalEarned: Number(existingWallet.total_earned || 0),
        totalSpent: Number(existingWallet.total_spent || 0),
        totalPlatformFees: Number(existingWallet.total_platform_fees || 0),
        isFrozen: Boolean(existingWallet.is_frozen),
        freezeReason: existingWallet.freeze_reason,
        createdAt: existingWallet.created_at,
        updatedAt: existingWallet.updated_at,
      };
    }
  } catch {
    // If table doesn't exist yet, continue to reconciliation
  }

  // 2. Derive balance from existing profiles and ledger if wallets table is empty/new
  let available = 0;
  let earned = 0;
  let spent = 0;
  let deposited = 0;
  let platformFees = 0;

  if (walletType === "freelancer") {
    const { data: flProfile } = await adminClient
      .from("freelancer_profiles")
      .select("id, available_balance, total_earned")
      .eq("user_id", userId)
      .maybeSingle();

    available = Number(flProfile?.available_balance || 0);
    earned = Number(flProfile?.total_earned || 0);
  } else if (walletType === "client") {
    const { data: clProfile } = await adminClient
      .from("client_profiles")
      .select("id, total_spent")
      .eq("user_id", userId)
      .maybeSingle();

    spent = Number(clProfile?.total_spent || 0);
    // Client wallet available funds derived from net credited deposits minus spent
    const { data: clientTxs = [] } = await adminClient
      .from("transactions")
      .select("amount, type, status, metadata")
      .eq("from_user_id", userId)
      .eq("status", "completed");

    const depositTxs = (clientTxs || []).filter(
      (t: any) =>
        t.metadata?.record_kind !== "payment_order" &&
        (t.type === "wallet_deposit" ||
          t.type === "deposit" ||
          t.metadata?.ledger_type === "deposit" ||
          t.metadata?.ledger_type === "wallet_deposit")
    );
    deposited = depositTxs.reduce(
      (sum: number, t: any) => sum + Number(t.metadata?.gross_amount ?? t.amount ?? 0),
      0
    );
    const netCredited = depositTxs.reduce(
      (sum: number, t: any) => sum + Number(t.metadata?.net_credit ?? t.amount ?? 0),
      0
    );
    platformFees = depositTxs.reduce(
      (sum: number, t: any) => sum + Number(t.metadata?.platform_fee ?? 0),
      0
    );

    available = Math.max(0, netCredited - spent);
  }

  // Calculate active reserved milestone commitments (only funded milestones)
  let reserved = 0;
  if (walletType === "client") {
    const { data: clProfile } = await adminClient
      .from("client_profiles")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (clProfile?.id) {
      const [{ data: contracts = [] }, fundingTxs] = await Promise.all([
        adminClient
          .from("contracts")
          .select("id, status, milestones(id, amount, status)")
          .eq("client_id", clProfile.id),
        fetchCompletedMilestoneFundingTxs(adminClient, { fromUserId: userId }),
      ]);

      const fundedIds = new Set<string>(
        (fundingTxs || []).map((t: any) => t.milestone_id).filter(Boolean)
      );

      (contracts || []).forEach((c: any) => {
        (c.milestones || []).forEach((m: any) => {
          const isFunded = m.status === "funded" || fundedIds.has(m.id);
          if (isFunded && m.status !== "approved" && m.status !== "cancelled") {
            reserved += Number(m.amount || 0);
          }
        });
      });
    }

    available = Math.max(0, available - reserved);
  }

  // 3. Try to insert row into wallets table for future fast reads
  try {
    const { data: newWallet } = await adminClient
      .from("wallets")
      .insert({
        user_id: userId,
        wallet_type: walletType,
        currency,
        available_balance: available,
        reserved_balance: reserved,
        pending_balance: 0,
        total_earned: earned,
        total_spent: spent,
        total_deposited: deposited,
        total_platform_fees: platformFees,
      })
      .select()
      .maybeSingle();

    if (newWallet) {
      return {
        id: newWallet.id,
        userId: newWallet.user_id,
        walletType: newWallet.wallet_type,
        currency: newWallet.currency,
        availableBalance: Number(newWallet.available_balance || 0),
        reservedBalance: Number(newWallet.reserved_balance || 0),
        pendingBalance: Number(newWallet.pending_balance || 0),
        totalDeposited: Number(newWallet.total_deposited || 0),
        totalWithdrawn: Number(newWallet.total_withdrawn || 0),
        totalEarned: Number(newWallet.total_earned || 0),
        totalSpent: Number(newWallet.total_spent || 0),
        totalPlatformFees: Number(newWallet.total_platform_fees || 0),
        isFrozen: Boolean(newWallet.is_frozen),
        freezeReason: newWallet.freeze_reason,
        createdAt: newWallet.created_at,
        updatedAt: newWallet.updated_at,
      };
    }
  } catch {
    // If insert fails (table not created), return synthesized wallet
  }

  // Synthesized wallet record
  return {
    id: `wal-${userId.slice(0, 8)}`,
    userId,
    walletType,
    currency,
    availableBalance: available,
    reservedBalance: reserved,
    pendingBalance: 0,
    totalDeposited: deposited,
    totalWithdrawn: 0,
    totalEarned: earned,
    totalSpent: spent,
    totalPlatformFees: platformFees,
    isFrozen: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Updates wallet balances and synchronizes profile tables
 */
export async function syncWalletBalances(
  userId: string,
  walletType: "client" | "freelancer",
  newAvailable: number,
  currency: SupportedCurrency = DEFAULT_CURRENCY,
  additionalUpdates: {
    reserved?: number;
    pending?: number;
    earned?: number;
    spent?: number;
    withdrawn?: number;
    deposited?: number;
    platformFees?: number;
  } = {}
) {
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }

  const adminClient = (await createAdminClient()) as any;

  // 1. Update wallets table if present
  try {
    await adminClient
      .from("wallets")
      .update({
        available_balance: newAvailable,
        ...(additionalUpdates.reserved !== undefined && { reserved_balance: additionalUpdates.reserved }),
        ...(additionalUpdates.pending !== undefined && { pending_balance: additionalUpdates.pending }),
        ...(additionalUpdates.earned !== undefined && { total_earned: additionalUpdates.earned }),
        ...(additionalUpdates.spent !== undefined && { total_spent: additionalUpdates.spent }),
        ...(additionalUpdates.withdrawn !== undefined && { total_withdrawn: additionalUpdates.withdrawn }),
        ...(additionalUpdates.deposited !== undefined && { total_deposited: additionalUpdates.deposited }),
        ...(additionalUpdates.platformFees !== undefined && { total_platform_fees: additionalUpdates.platformFees }),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("wallet_type", walletType)
      .eq("currency", currency);
  } catch {
    // Ignore if table not present
  }

  // 2. Synchronize legacy profile balances for backward compatibility
  if (walletType === "freelancer") {
    const updatePayload: any = {
      available_balance: newAvailable,
      updated_at: new Date().toISOString(),
    };
    if (additionalUpdates.earned !== undefined) {
      updatePayload.total_earned = additionalUpdates.earned;
    }
    await adminClient
      .from("freelancer_profiles")
      .update(updatePayload)
      .eq("user_id", userId);
  } else if (walletType === "client") {
    if (additionalUpdates.spent !== undefined) {
      await adminClient
        .from("client_profiles")
        .update({
          total_spent: additionalUpdates.spent,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);
    }
  }
}

/**
 * Freezes or unfreezes a wallet (Super Admin action)
 */
export async function setWalletFreezeState(
  userId: string,
  isFrozen: boolean,
  reason: string,
  adminId: string
) {
  if (!isWalletEnabled()) {
    throw new Error(WALLET_DISABLED_ERROR);
  }

  const adminClient = (await createAdminClient()) as any;

  try {
    await adminClient
      .from("wallets")
      .update({
        is_frozen: isFrozen,
        freeze_reason: isFrozen ? reason : null,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);
  } catch {
    // ignore
  }

  // Log administrative audit record
  await adminClient.from("admin_audit_logs").insert({
    admin_id: adminId,
    action: isFrozen ? "FREEZE_WALLET" : "UNFREEZE_WALLET",
    resource_type: "wallet",
    resource_id: userId,
    notes: reason,
  });

  return { success: true, isFrozen };
}

