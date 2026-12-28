import { Metadata } from "next";
import { getFreelancerInvoices } from "@/app/actions/freelancer";
import FreelancerInvoicesView from "./FreelancerInvoicesView";

export const metadata: Metadata = {
  title: "Earnings Invoices & Tax Receipts | WEYVORA",
  description: "View, download, and print official tax invoices and settlement statements for completed milestones.",
};

export default async function FreelancerInvoicesPage() {
  const { invoices = [] } = await getFreelancerInvoices();

  return <FreelancerInvoicesView invoices={invoices || []} />;
}

