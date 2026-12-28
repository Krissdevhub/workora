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
    const { amount, orderType, milestoneId, contractId, currency, notes } = body;

    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: "Invalid payment amount" }, { status: 400 });
    }

    const order = await PaymentOrderService.createOrder({
      userId: user.id,
      amount: Number(amount),
      orderType: orderType || "wallet_deposit",
      milestoneId,
      contractId,
      currency,
      notes,
    });

    return NextResponse.json({ success: true, order });
  } catch (err: any) {
    console.error("Payment Order API error:", err.message);
    return NextResponse.json({ error: err.message || "Failed to create order" }, { status: 500 });
  }
}

