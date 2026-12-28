import { NextRequest, NextResponse } from "next/server";
import { WebhookService, isWalletEnabled, WALLET_DISABLED_ERROR } from "@/lib/financial";

export const dynamic = "force-dynamic";

/**
 * Razorpay Webhook Endpoint
 * Consumes raw body to authenticate HMAC SHA256 signature and idempotently dispatches event
 */
export async function POST(req: NextRequest) {
  try {
    if (!isWalletEnabled()) {
      return NextResponse.json({ error: WALLET_DISABLED_ERROR }, { status: 503 });
    }

    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json(
        { error: "Missing x-razorpay-signature header." },
        { status: 400 }
      );
    }

    const rawBody = await req.text();
    if (!rawBody) {
      return NextResponse.json(
        { error: "Empty request payload." },
        { status: 400 }
      );
    }

    const result = await WebhookService.handleRazorpayWebhook(rawBody, signature);
    return NextResponse.json({ success: true, result }, { status: 200 });
  } catch (err: any) {
    console.error("Razorpay Webhook Error:", err.message);
    return NextResponse.json(
      { error: err.message || "Webhook processing failed" },
      { status: 400 }
    );
  }
}

