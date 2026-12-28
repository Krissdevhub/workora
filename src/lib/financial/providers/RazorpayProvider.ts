/**
 * WEYVORA Razorpay Provider Adapter
 * Enterprise Razorpay integration supporting Standard Checkout, Webhooks, HMAC verification & Refunds
 */

import crypto from "crypto";
import {
  PaymentProvider,
  CreateOrderParams,
  PaymentOrderResult,
  VerifySignatureParams,
  WebhookVerificationParams,
  CreateRefundParams,
  RefundResult,
} from "./PaymentProvider";

export class RazorpayProvider implements PaymentProvider {
  public readonly name = "razorpay";
  private keyId: string;
  private keySecret: string;
  private webhookSecret: string;

  constructor() {
    this.keyId = process.env.RAZORPAY_KEY_ID || "";
    this.keySecret = process.env.RAZORPAY_KEY_SECRET || "";
    this.webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  }

  /**
   * Whether Razorpay is explicitly enabled via environment variable
   */
  public get isEnabled(): boolean {
    return process.env.PAYMENT_PROVIDER_ENABLED === "true";
  }

  /**
   * Whether Razorpay API keys are configured in environment
   */
  public get isConfigured(): boolean {
    return Boolean(this.keyId && this.keySecret);
  }

  /**
   * Creates a Razorpay Order server-side via the official REST API
   */
  public async createOrder(params: CreateOrderParams): Promise<PaymentOrderResult> {
    if (!this.isEnabled) {
      throw new Error(
        "Payment provider is currently disabled (PAYMENT_PROVIDER_ENABLED=false). Online checkout is paused pending merchant onboarding."
      );
    }

    if (!this.isConfigured) {
      throw new Error(
        "Razorpay credentials missing. Please configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
      );
    }

    const payload = {
      amount: params.amountMinor, // Razorpay takes amounts in integer paise
      currency: params.currency || "INR",
      receipt: params.receipt,
      notes: {
        ...(params.notes || {}),
        userId: params.userId,
        platform: "WEYVORA",
      },
    };

    const authHeader = Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64");

    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let parsedError;
      try {
        parsedError = JSON.parse(errorText);
      } catch {
        parsedError = { description: errorText };
      }
      throw new Error(
        `Razorpay order creation failed (${response.status}): ${parsedError.error?.description || errorText}`
      );
    }

    const orderData = await response.json();

    return {
      provider: "razorpay",
      providerOrderId: orderData.id,
      amount: params.amount,
      amountMinor: orderData.amount,
      currency: orderData.currency,
      keyId: this.keyId,
      status: "created",
    };
  }

  /**
   * Verifies payment authenticity using HMAC SHA256 signature
   * signature = hmac_sha256(order_id + "|" + payment_id, key_secret)
   */
  public verifyPaymentSignature(params: VerifySignatureParams): boolean {
    if (!this.keySecret) {
      console.warn("Cannot verify Razorpay payment signature: RAZORPAY_KEY_SECRET is not configured.");
      return false;
    }

    if (!params.orderId || !params.paymentId || !params.signature) {
      return false;
    }

    try {
      const text = `${params.orderId}|${params.paymentId}`;
      const expectedSignature = crypto
        .createHmac("sha256", this.keySecret)
        .update(text)
        .digest("hex");

      return crypto.timingSafeEqual(
        Buffer.from(expectedSignature, "utf8"),
        Buffer.from(params.signature, "utf8")
      );
    } catch (err) {
      console.error("Razorpay signature verification error:", err);
      return false;
    }
  }

  /**
   * Verifies incoming webhook signature using HMAC SHA256 with the raw request body
   */
  public verifyWebhookSignature(params: WebhookVerificationParams): boolean {
    const secret = params.webhookSecret || this.webhookSecret;
    if (!secret) {
      console.warn("Razorpay webhook verification skipped: RAZORPAY_WEBHOOK_SECRET is not configured.");
      return false;
    }

    if (!params.rawBody || !params.signature) {
      return false;
    }

    try {
      const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(params.rawBody)
        .digest("hex");

      return crypto.timingSafeEqual(
        Buffer.from(expectedSignature, "utf8"),
        Buffer.from(params.signature, "utf8")
      );
    } catch (err) {
      console.error("Razorpay webhook signature verification error:", err);
      return false;
    }
  }

  /**
   * Initiates a refund for a previously captured payment
   */
  public async createRefund(params: CreateRefundParams): Promise<RefundResult> {
    if (!this.isEnabled || !this.isConfigured) {
      throw new Error("Razorpay provider is not active to process external refunds.");
    }

    const payload: any = {
      notes: params.notes || {},
    };
    if (params.amountMinor) {
      payload.amount = params.amountMinor;
    }

    const authHeader = Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64");

    const response = await fetch(`https://api.razorpay.com/v1/payments/${params.paymentId}/refund`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Razorpay refund failed (${response.status}): ${err}`);
    }

    const refundData = await response.json();
    return {
      provider: "razorpay",
      refundId: refundData.id,
      paymentId: params.paymentId,
      amount: refundData.amount ? refundData.amount / 100 : params.amount || 0,
      status: refundData.status === "processed" ? "processed" : "pending",
    };
  }
}

// Singleton provider instance
export const razorpayProvider = new RazorpayProvider();

