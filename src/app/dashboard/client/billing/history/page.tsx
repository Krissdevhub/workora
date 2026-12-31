import { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import HistoryView from "./HistoryView";
import { CreditCard, ChevronLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Transaction Ledger",
  description: "Complete chronological history of payments, releases, and escrow movements.",
};

export const dynamic = "force-dynamic";

export default async function BillingHistoryPage() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/login?redirectTo=/dashboard/client/billing/history");
  }

  const { user, adminClient } = clientData;

  const { data: transactions, error } = await adminClient
    .from("transactions")
    .select(`
      id,
      reference_id,
      type,
      status,
      amount,
      currency,
      description,
      created_at,
      contract_id,
      milestone_id,
      contracts (
        id,
        title
      )
    `)
    .eq("from_user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching transactions:", error.message);
  }

  const formattedTransactions = (transactions || []).map((tx: any) => ({
    ...tx,
    contract: tx.contracts,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/client/billing"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Billing
        </Link>
      </div>

      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <CreditCard className="w-4 h-4 text-[#1B3A6B]" />
          <span>Finance & Ledger</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Transaction History
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Detailed audit trail of all project disbursements and escrow operations.
        </p>
      </div>

      <HistoryView initialTransactions={formattedTransactions} />
    </div>
  );
}

