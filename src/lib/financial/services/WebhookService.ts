/**
 * WEYVORA Webhook Service
 * Idempotent Razorpay Webhook Event Processor with HMAC Raw-Body Verification
 */

import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { razorpayProvider } from "../providers/RazorpayProvider";
import { PaymentOrderService } from "./PaymentOrderService";
import { isWalletEnabled, WALLET_DISABLED_ERROR } from "../featureFlags";

export class WebhookService {
  /**
   * Processes incoming webhook from Razorpay
   */
  public static async handleRazorpayWebhook(rawBody: string, signature: string) {
    if (!isWalletEnabled()) {
      throw new Error(WALLET_DISABLED_ERROR);
    }

    const adminClient = (await createAdminClient()) as any;

    // 1. Verify HMAC SHA256 Signature using raw body
    const isValid = razorpayProvider.verifyWebhookSignature({
      rawBody,
      signature,
    });

    if (!isValid) {
      throw new Error("Invalid Razorpay webhook signature. Request rejected.");
    }

    const payload = JSON.parse(rawBody);
    const eventId = payload.event_id || payload.id || `evt_${Date.now()}`;
    const eventType = payload.event;
    const rawHash = crypto.createHash("sha256").update(rawBody).digest("hex");

    // 2. Check for duplicate webhook (Idempotency)
    try {
      const { data: existingEvent } = await adminClient
        .from("payment_events")
        .select("id, status")
        .eq("provider", "razorpay")
        .eq("event_id", eventId)
        .maybeSingle();

      if (existingEvent) {
        return {
          status: "duplicate",
          message: `Webhook event ${eventId} already processed.`,
        };
      }

      // Record event in received state
      await adminClient.from("payment_events").insert({
        provider: "razorpay",
        event_id: eventId,
        event_type: eventType,
        payload,
        raw_payload_hash: rawHash,
        status: "received",
      });
    } catch {
      // If table pending, continue safely
    }

    // 3. Dispatch specific event handler
    let processResult = { success: true };
    try {
      if (eventType === "payment.captured") {
        const paymentEntity = payload.payload?.payment?.entity;
        const orderId = paymentEntity?.order_id;
        const paymentId = paymentEntity?.id;

        if (orderId && paymentId) {
          // Find matching internal order
          const { data: order } = await adminClient
            .from("payment_orders")
            .select("*")
            .eq("provider_order_id", orderId)
            .maybeSingle();

          if (order && order.status !== "paid") {
            await PaymentOrderService.verifyAndSettlePayment({
              orderReference: order.order_reference,
              providerOrderId: orderId,
              paymentId,
              signature: "webhook_verified",
              userId: order.user_id,
            });
          }
        }
      } else if (eventType === "payment.failed") {
        const paymentEntity = payload.payload?.payment?.entity;
        const orderId = paymentEntity?.order_id;
        if (orderId) {
          await adminClient
            .from("payment_orders")
            .update({
              status: "failed",
              failure_reason: paymentEntity.error_description || "Payment failed at gateway",
              updated_at: new Date().toISOString(),
            })
            .eq("provider_order_id", orderId);
        }
      }

      // Update event status to processed
      try {
        await adminClient
          .from("payment_events")
          .update({
            status: "processed",
            processed_at: new Date().toISOString(),
          })
          .eq("provider", "razorpay")
          .eq("event_id", eventId);
      } catch {
        // ignore
      }
    } catch (err: any) {
      console.error(`Error processing webhook ${eventType}:`, err);
      try {
        await adminClient
          .from("payment_events")
          .update({
            status: "failed",
            error_message: err.message,
          })
          .eq("provider", "razorpay")
          .eq("event_id", eventId);
      } catch {
        // ignore
      }
      throw err;
    }

    return {
      status: "processed",
      eventId,
      eventType,
    };
  }
}

