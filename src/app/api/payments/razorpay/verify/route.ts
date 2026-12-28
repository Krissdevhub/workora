import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PaymentOrderService, isWalletEnabled, WALLET_DISABLED_ERROR } from "@/lib/financial";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    if (!isWalletEnabled()) {
      return NextResponse.json({ error: WALLET_DISABLED_ERROR }, { status: 503 });
    }

    const supabase = (await createClient()) as any;
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { orderReference, providerOrderId, paymentId, signature } = body;

    if (!orderReference || !providerOrderId || !paymentId || !signature) {
      return NextResponse.json(
        { error: "Missing required payment verification parameters." },
        { status: 400 }
      );
    }

    const result = await PaymentOrderService.verifyAndSettlePayment({
      orderReference,
      providerOrderId,
      paymentId,
      signature,
      userId: user.id,
    });

    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    console.error("Payment Verification API error:", err.message);
    return NextResponse.json(
      { error: err.message || "Payment verification failed." },
      { status: 400 }
    );
  }
}

