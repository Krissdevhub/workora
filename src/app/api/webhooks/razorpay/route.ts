import { NextRequest, NextResponse } from "next/server";
import { WebhookService } from "@/lib/financial";

export const dynamic = "force-dynamic";

/**
 * Razorpay Webhook Endpoint
 * Consumes raw body to authenticate HMAC SHA256 signature and idempotently dispatches event
 */
export async function POST(req: NextRequest) {
  try {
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

