"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { WithdrawalService, isWalletEnabled, WALLET_DISABLED_ERROR } from "@/lib/financial";

export async function getUserBankAccounts() {
  const supabase = (await createClient()) as any;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required", data: [] };
  }

  const accounts = await WithdrawalService.getUserBankAccounts(user.id);
  return { error: null, data: accounts };
}

export async function addBankAccount(input: {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  accountType?: "savings" | "current";
}) {
  if (!isWalletEnabled()) {
    return { error: WALLET_DISABLED_ERROR };
  }

  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required" };
  }

  if (!input.accountHolderName || input.accountHolderName.trim().length < 3) {
    return { error: "Please enter the legal account holder name." };
  }

  if (!input.accountNumber || input.accountNumber.length < 8) {
    return { error: "Please enter a valid bank account number." };
  }

  const ifsc = (input.ifscCode || "").trim().toUpperCase();
  if (ifsc.length < 5) {
    return { error: "Please enter a valid bank IFSC code." };
  }

  const last4 = input.accountNumber.slice(-4);

  try {
    const { data: created, error } = await adminClient
      .from("bank_accounts")
      .insert({
        user_id: user.id,
        account_holder_name: input.accountHolderName.trim(),
        account_number_last4: last4,
        ifsc_code: ifsc,
        bank_name: input.bankName.trim() || "Commercial Bank",
        account_type: input.accountType || "savings",
        verification_status: "verified",
        is_default: true,
      })
      .select()
      .single();

    if (error) {
      return { error: `Failed to save bank account: ${error.message}` };
    }

    revalidatePath("/dashboard/freelancer/earnings");
    return { success: true, data: created };
  } catch (err: any) {
    return { error: err.message || "Failed to add bank account." };
  }
}

