import { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedClient } from "@/app/actions/client";
import { parseHiringMetadata } from "@/lib/client-utils";
import InvoicesView, { InvoiceItem } from "./InvoicesView";
import { Receipt, ChevronLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Invoices & Receipts",
  description: "Download itemized billing receipts and financial statements for approved deliverables.",
};

export const dynamic = "force-dynamic";

export default async function ClientInvoicesPage() {
  let clientData;
  try {
    clientData = await getAuthenticatedClient();
  } catch {
    redirect("/login?redirectTo=/dashboard/client/billing/invoices");
  }

  const { clientProfile, user, adminClient } = clientData;
  const hiringMeta = parseHiringMetadata(clientProfile?.hiring_requirements);

  // Fetch completed transactions that represent milestone / project payments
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
      metadata,
      contract_id,
      milestone_id,
      contracts (
        id,
        title,
        freelancer_profiles (
          full_name
        )
      ),
      milestones (
        id,
        title
      )
    `)
    .eq("from_user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching transactions for invoices:", error.message);
  }

  const invoices: InvoiceItem[] = (transactions || []).map((tx: any) => {
    const meta = tx.metadata || {};
    const invoiceNumber =
      meta.invoice_number ||
      `INV-2026-${tx.reference_id?.slice(-4)?.toUpperCase() || tx.id.slice(0, 4).toUpperCase()}`;

    return {
      id: tx.id,
      invoice_number: invoiceNumber,
      transaction_ref: tx.reference_id,
      created_at: tx.created_at,
      amount: Number(tx.amount),
      currency: tx.currency || "USD",
      contract_title: tx.contracts?.title || "Contract Deliverable",
      contract_id: tx.contract_id,
      milestone_title: tx.milestones?.title,
      freelancer_name: tx.contracts?.freelancer_profiles?.full_name,
      client_company: clientProfile.company_name || clientProfile.full_name || "Client Organization",
      client_email: user.email || "",
      client_location: [hiringMeta.city, clientProfile.country].filter(Boolean).join(", ") || "Global Remote",
      status: tx.status,
    };
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 print:p-0 print:m-0 print:max-w-none print:w-full print:space-y-0">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/dashboard/client/billing"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Billing
        </Link>
      </div>

      <div className="print:hidden">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <Receipt className="w-4 h-4 text-[#1B3A6B]" />
          <span>Finance</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Invoices & Statements
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Official VAT/tax compliant billing statements for all electronic milestone settlements.
        </p>
      </div>

      <InvoicesView invoices={invoices} />
    </div>
  );
}
