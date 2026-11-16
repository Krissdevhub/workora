/**
 * Workora Payment Provider Abstraction
 * Defines universal contracts for payment order generation, signature verification, webhooks, and refunds
 */

export interface CreateOrderParams {
  amount: number;             // Major units (e.g., 500.00)
  amountMinor: number;        // Minor units (e.g., 50000 paise)
  currency: string;           // "INR"
  receipt: string;            // Internal reference (e.g. ORD-xxx)
  notes?: Record<string, string>;
  userId: string;
}

export interface PaymentOrderResult {
  provider: string;
  providerOrderId: string;
  amount: number;
  amountMinor: number;
  currency: string;
  keyId?: string;
  status: "created" | "attempted" | "paid" | "failed";
}

export interface VerifySignatureParams {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface WebhookVerificationParams {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}

export interface CreateRefundParams {
  paymentId: string;
  amount?: number;
  amountMinor?: number;
  currency?: string;
  notes?: Record<string, string>;
}

export interface RefundResult {
  provider: string;
  refundId: string;
  paymentId: string;
  amount: number;
  status: "pending" | "processed" | "failed";
}

export interface PaymentProvider {
  readonly name: string;
  readonly isEnabled: boolean;
  readonly isConfigured: boolean;

  createOrder(params: CreateOrderParams): Promise<PaymentOrderResult>;
  verifyPaymentSignature(params: VerifySignatureParams): boolean;
  verifyWebhookSignature(params: WebhookVerificationParams): boolean;
  createRefund(params: CreateRefundParams): Promise<RefundResult>;
}

export function getPaymentProvider(providerName?: string): PaymentProvider {
  const chosen = (providerName || process.env.PAYMENT_PROVIDER || "manual_upi").toLowerCase();
  if (chosen === "razorpay") {
    const { razorpayProvider } = require("./RazorpayProvider");
    return razorpayProvider;
  }
  const { manualUPIProvider } = require("./ManualUPIProvider");
  return manualUPIProvider;
}

