/**
 * Workora Payment Order Service
 * Orchestrates payment order creation, verification, and ledger settlement
 * Supports both Manual UPI and Razorpay providers with 5% deposit platform fee deduction
 */

import { createAdminClient } from "@/lib/supabase/server";
import { razorpayProvider } from "../providers/RazorpayProvider";
import { manualUPIProvider } from "../providers/ManualUPIProvider";
import { SupportedCurrency, DEFAULT_CURRENCY } from "../types";
import { toMinorUnits } from "../currency";
import { executeLedgerTransaction } from "../ledger";
import { syncWalletBalances, getOrCreateWallet } from "../wallet";
import { calculateDepositFee, getConfiguredDepositFeePercentage } from "../commission";

export interface CreatePaymentOrderInput {
  userId: string;
  orderType: "milestone_funding" | "wallet_deposit" | "contract_funding";
  amount: number;
  currency?: SupportedCurrency;
  provider?: "manual_upi" | "razorpay";
  milestoneId?: string;
  contractId?: string;
  idempotencyKey?: string;
  notes?: Record<string, string>;
}

export interface VerifyPaymentInput {
  orderReference: string;
  providerOrderId: string;
  paymentId: string;
  signature: string;
  userId: string;
}

export class PaymentOrderService {
  /**
   * Generates a new payment order for client checkout
   */
  public static async createOrder(input: CreatePaymentOrderInput) {
    const adminClient = (await createAdminClient()) as any;
    const currency = input.currency || DEFAULT_CURRENCY;
    const amount = Number(input.amount);

    if (isNaN(amount) || amount <= 0) {
      throw new Error("Invalid order amount. Must be greater than zero.");
    }

    const amountMinor = toMinorUnits(amount, currency);
    const orderRef = `ORD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // 1. Calculate deposit platform fee (5% default, configurable)
    const feeRate = await getConfiguredDepositFeePercentage();
    const feeCalc = calculateDepositFee(amount, feeRate, currency);

    // 2. Check idempotency if key provided
    if (input.idempotencyKey) {
      try {
        const { data: existing } = await adminClient
          .from("payment_orders")
          .select("*")
          .eq("idempotency_key", input.idempotencyKey)
          .maybeSingle();

        if (existing) {
          return {
            orderReference: existing.order_reference,
            providerOrderId: existing.provider_order_id,
            amount: Number(existing.amount),
            feeAmount: Number(existing.fee_amount || 0),
            netAmount: Number(existing.net_amount || existing.amount),
            currency: existing.currency,
            status: existing.status,
            isExisting: true,
          };
        }
      } catch {
        // Table not present yet, continue
      }
    }

    // 3. Determine provider
    const chosenProvider = (input.provider || process.env.PAYMENT_PROVIDER || "manual_upi").toLowerCase();
    let providerOrderId = `mock_${orderRef}`;
    let providerKeyId = "";
    let upiConfig: any = null;

    if (chosenProvider === "manual_upi") {
      upiConfig = await manualUPIProvider.getUpiConfig();
      providerOrderId = `upi_${orderRef}`;
      providerKeyId = upiConfig.upiId;
    } else if (chosenProvider === "razorpay" && razorpayProvider.isEnabled && razorpayProvider.isConfigured) {
      const providerRes = await razorpayProvider.createOrder({
        amount,
        amountMinor,
        currency,
        receipt: orderRef,
        userId: input.userId,
        notes: input.notes,
      });
      providerOrderId = providerRes.providerOrderId;
      providerKeyId = providerRes.keyId || "";
    }

    // Dynamic UPI deep link for mobile apps & QR codes
    let upiIntentUrl: string | undefined;
    if (upiConfig) {
      const encodedName = encodeURIComponent(upiConfig.recipientName);
      const encodedNote = encodeURIComponent(`Workora Wallet Deposit ${orderRef}`);
      upiIntentUrl = `upi://pay?pa=${upiConfig.upiId}&pn=${encodedName}&am=${amount.toFixed(2)}&cu=${currency}&tr=${orderRef}&tn=${encodedNote}`;
    }

    // 4. Save to payment_orders table
    try {
      await adminClient.from("payment_orders").insert({
        order_reference: orderRef,
        user_id: input.userId,
        order_type: input.orderType,
        amount,
        amount_minor: amountMinor,
        fee_amount: feeCalc.platformFee,
        fee_minor: feeCalc.platformFeeMinor,
        net_amount: feeCalc.netWalletCredit,
        net_minor: feeCalc.netWalletCreditMinor,
        currency,
        provider: chosenProvider,
        provider_order_id: providerOrderId,
        status: "created",
        milestone_id: input.milestoneId || null,
        contract_id: input.contractId || null,
        idempotency_key: input.idempotencyKey || null,
        metadata: {
          notes: input.notes || {},
          fee_percentage: feeRate,
          platform_fee: feeCalc.platformFee,
          net_credit: feeCalc.netWalletCredit,
          upi_id: upiConfig?.upiId,
          upi_intent_url: upiIntentUrl,
        },
      });
    } catch (err: any) {
      console.warn("Could not insert to payment_orders:", err.message);
    }

    return {
      orderReference: orderRef,
      provider: chosenProvider,
      providerOrderId,
      amount,
      amountMinor,
      feeAmount: feeCalc.platformFee,
      feeMinor: feeCalc.platformFeeMinor,
      netAmount: feeCalc.netWalletCredit,
      netMinor: feeCalc.netWalletCreditMinor,
      feePercentage: feeRate,
      currency,
      providerKeyId,
      isProviderEnabled: chosenProvider === "manual_upi" ? true : razorpayProvider.isEnabled,
      upiId: upiConfig?.upiId,
      recipientName: upiConfig?.recipientName,
      qrCodeUrl: upiConfig?.qrCodeUrl,
      upiIntentUrl,
      status: "created",
    };
  }

  /**
   * Verifies and settles a captured payment in the double-entry ledger (for automated gateways like Razorpay)
   */
  public static async verifyAndSettlePayment(input: VerifyPaymentInput) {
    const adminClient = (await createAdminClient()) as any;

    // 1. Signature verification
    if (razorpayProvider.isEnabled && razorpayProvider.isConfigured) {
      const isValid = razorpayProvider.verifyPaymentSignature({
        orderId: input.providerOrderId,
        paymentId: input.paymentId,
        signature: input.signature,
      });

      if (!isValid) {
        throw new Error("Payment signature verification failed. Untrusted payment response.");
      }
    }

    // 2. Fetch order record
    let order: any = null;
    try {
      const { data } = await adminClient
        .from("payment_orders")
        .select("*")
        .eq("order_reference", input.orderReference)
        .maybeSingle();
      order = data;
    } catch {
      // ignore
    }

    if (order && (order.status === "paid" || order.status === "verified")) {
      return { success: true, alreadySettled: true, orderReference: input.orderReference };
    }

    const amount = Number(order?.amount || 0);
    const currency = (order?.currency || DEFAULT_CURRENCY) as SupportedCurrency;
    const orderType = order?.order_type || "wallet_deposit";

    // Calculate 5% fee and net wallet credit
    const feeRate = await getConfiguredDepositFeePercentage();
    const feeCalc = calculateDepositFee(amount, feeRate, currency);
    const feeAmount = feeCalc.platformFee;
    const netCredit = feeCalc.netWalletCredit;
    const paymentMinor = feeCalc.paymentAmountMinor;
    const feeMinor = feeCalc.platformFeeMinor;
    const netCreditMinor = feeCalc.netWalletCreditMinor;

    // 3. Double-entry ledger settlement
    if (orderType === "wallet_deposit") {
      // Initialize wallet before recording deposit transaction to prevent double-counting
      const wallet = await getOrCreateWallet(input.userId, "client", currency);

      await executeLedgerTransaction({
        type: "deposit",
        description: `Wallet Deposit via Gateway (${input.paymentId})`,
        currency,
        fromUserId: input.userId,
        toUserId: input.userId,
        metadata: {
          payment_id: input.paymentId,
          order_reference: input.orderReference,
          provider_order_id: input.providerOrderId,
          gross_amount: amount,
          platform_fee: feeAmount,
          net_credit: netCredit,
        },
        entries: [
          {
            accountType: "payment_gateway",
            accountId: "gateway_settlement",
            entryType: "debit",
            amount,
            amountMinor: paymentMinor,
            currency,
            description: `Payment gateway cash receipt: ${input.paymentId}`,
          },
          {
            accountType: "client_wallet",
            accountId: input.userId,
            entryType: "credit",
            amount: netCredit,
            amountMinor: netCreditMinor,
            currency,
            description: `Client wallet net credit (after 5% platform fee)`,
          },
          {
            accountType: "platform_revenue",
            accountId: "platform",
            entryType: "credit",
            amount: feeAmount,
            amountMinor: feeMinor,
            currency,
            description: `Workora platform deposit fee (5%)`,
          },
        ],
      });

      // Update client wallet
      await syncWalletBalances(input.userId, "client", wallet.availableBalance + netCredit, currency, {
        spent: wallet.totalSpent,
        deposited: wallet.totalDeposited + amount,
        platformFees: (wallet.totalPlatformFees || 0) + feeAmount,
      });
    } else if (orderType === "milestone_funding" && order?.milestone_id) {
      await executeLedgerTransaction({
        type: "milestone_funding",
        description: `Milestone Escrow Funding via Gateway (${input.paymentId})`,
        currency,
        fromUserId: input.userId,
        milestoneId: order.milestone_id,
        contractId: order.contract_id,
        metadata: {
          payment_id: input.paymentId,
          order_reference: input.orderReference,
          milestone_id: order.milestone_id,
        },
        entries: [
          {
            accountType: "payment_gateway",
            accountId: "gateway_settlement",
            entryType: "debit",
            amount,
            amountMinor: paymentMinor,
            currency,
            description: `Payment gateway milestone funding receipt: ${input.paymentId}`,
          },
          {
            accountType: "milestone_escrow",
            accountId: order.milestone_id,
            entryType: "credit",
            amount,
            amountMinor: paymentMinor,
            currency,
            description: `Milestone escrow reservation: ${order.milestone_id}`,
          },
        ],
      });

      // Update milestone status to funded
      await adminClient
        .from("milestones")
        .update({ status: "funded" })
        .eq("id", order.milestone_id);
    }

    // 4. Update order status
    try {
      await adminClient
        .from("payment_orders")
        .update({
          status: "paid",
          payment_id: input.paymentId,
          signature: input.signature,
          fee_amount: feeAmount,
          fee_minor: feeMinor,
          net_amount: netCredit,
          net_minor: netCreditMinor,
          updated_at: new Date().toISOString(),
        })
        .eq("order_reference", input.orderReference);
    } catch {
      // ignore
    }

    return {
      success: true,
      orderReference: input.orderReference,
      amount,
      platformFee: feeAmount,
      netWalletCredit: netCredit,
      currency,
    };
  }
}
