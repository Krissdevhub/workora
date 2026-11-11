"use client";

import { useState } from "react";
import Link from "next/link";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  Receipt,
  Search,
  Download,
  Printer,
  ExternalLink,
  ChevronLeft,
  Building2,
  CheckCircle2,
  ShieldCheck,
  Eye,
} from "lucide-react";

export interface InvoiceItem {
  id: string;
  invoice_number: string;
  transaction_ref: string;
  created_at: string;
  amount: number;
  currency: string;
  contract_title: string;
  contract_id?: string;
  milestone_title?: string;
  freelancer_name?: string;
  client_company: string;
  client_email: string;
  client_location: string;
  status: string;
}

interface InvoicesViewProps {
  invoices: InvoiceItem[];
}

export default function InvoicesView({ invoices }: InvoicesViewProps) {
  const { currency, formatCurrency } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);

  const filteredInvoices = invoices.filter((inv) => {
    return (
      inv.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.contract_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.transaction_ref.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrint = () => {
    if (isPrinting) return;
    setIsPrinting(true);
    window.print();
    setTimeout(() => {
      setIsPrinting(false);
    }, 1000);
  };

  const handleExportCSV = () => {
    if (invoices.length === 0) return;
    const headers = ["Invoice Number", "Date", "Transaction Ref", "Contract Title", "Freelancer", "Amount", "Currency", "Status"];
    const rows = invoices.map(inv => [
      `"${inv.invoice_number}"`,
      `"${new Date(inv.created_at).toLocaleDateString()}"`,
      `"${inv.transaction_ref}"`,
      `"${inv.contract_title.replace(/"/g, '""')}"`,
      `"${(inv.freelancer_name || "Freelancer").replace(/"/g, '""')}"`,
      inv.amount.toFixed(2),
      `"${inv.currency}"`,
      `"${inv.status}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `workora_client_invoices_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Print-specific style overrides */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm 15mm;
          }
          html, body {
            height: auto !important;
            min-height: 0 !important;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }
          aside,
          header,
          nav,
          .print\\:hidden,
          [data-no-print="true"] {
            display: none !important;
          }
          #invoice-modal-backdrop {
            position: static !important;
            inset: auto !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            display: block !important;
            width: 100% !important;
            height: auto !important;
          }
          #invoice-printable-card {
            position: static !important;
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 auto !important;
            padding: 24px !important;
            box-shadow: none !important;
            border: 1px solid #e5e7eb !important;
            border-radius: 12px !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
        }
      `}</style>

      {/* Search Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by invoice # or contract..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
          />
        </div>

        <div className="flex items-center gap-3">
          <p className="text-xs text-gray-500 font-medium hidden sm:block">
            Showing {filteredInvoices.length} of {invoices.length} total invoices
          </p>
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={invoices.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B3A6B] bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV Ledger
          </button>
        </div>
      </div>

      {filteredInvoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm print:hidden">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto mb-4">
            <Receipt className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No invoices generated yet
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            Invoices are automatically created and itemized whenever you approve and release milestone funds to talent.
          </p>
          <Link
            href="/dashboard/client/milestones"
            className="px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-sm font-medium hover:bg-[#152e55]"
          >
            Go to Milestones
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm print:hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Invoice #</th>
                  <th className="py-3.5 px-4">Contract / Project</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#1B3A6B]">
                      {inv.invoice_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-gray-900 text-xs">
                        {inv.contract_title}
                      </p>
                      {inv.milestone_title && (
                        <p className="text-[11px] text-gray-400">
                          {inv.milestone_title}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(inv.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 whitespace-nowrap">
                      {formatCurrency(inv.amount, {
                        fromCurrency: inv.currency || "USD",
                        showOriginal: true,
                      })}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Paid
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedInvoice(inv)}
                        className="px-3 py-1.5 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#1B3A6B]" />
                        View Statement
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Modal / Printable Statement */}
      {selectedInvoice && (
        <div
          id="invoice-modal-backdrop"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:static print:inset-auto print:bg-transparent print:p-0 print:m-0 print:overflow-visible print:block print:w-full print:h-auto"
        >
          <div
            id="invoice-printable-card"
            className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl space-y-6 my-8 animate-in fade-in zoom-in-95 duration-200 print:animate-none print:max-w-none print:w-full print:m-0 print:p-6 print:shadow-none print:border print:border-gray-200 print:rounded-xl print:break-inside-avoid print:page-break-inside-avoid print:break-after-avoid print:page-break-after-avoid"
          >
            {/* Modal Controls */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 print:hidden">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Official Workora Transaction Receipt
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={isPrinting}
                  className="px-3 py-1.5 bg-[#1B3A6B] text-white rounded-lg text-xs font-semibold hover:bg-[#152e55] transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {isPrinting ? "Preparing..." : "Print / Save PDF"}
                </button>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Invoice Header */}
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-black text-[#1B3A6B] tracking-tight">
                  WORKORA
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Operated by KrissDevHub Technologies
                </p>
                <p className="text-xs text-gray-400">
                  Global Skill Network & Escrow Platform
                </p>
              </div>

              <div className="text-right">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Statement
                </p>
                <p className="text-lg font-black text-gray-900 font-mono">
                  {selectedInvoice.invoice_number}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Date: {new Date(selectedInvoice.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Billed To / Billed By */}
            <div className="grid grid-cols-2 gap-6 p-4 bg-gray-50 rounded-xl text-xs">
              <div>
                <p className="font-bold text-gray-400 uppercase tracking-wider mb-1">
                  Billed To
                </p>
                <p className="font-bold text-gray-900 text-sm">
                  {selectedInvoice.client_company}
                </p>
                <p className="text-gray-600">{selectedInvoice.client_email}</p>
                <p className="text-gray-500">{selectedInvoice.client_location}</p>
              </div>

              <div>
                <p className="font-bold text-gray-400 uppercase tracking-wider mb-1">
                  Service Recipient
                </p>
                <p className="font-bold text-gray-900 text-sm">
                  {selectedInvoice.freelancer_name || "Verified Specialist"}
                </p>
                <p className="text-gray-600">Workora Escrow Clearing</p>
                <p className="font-mono text-[11px] text-[#1B3A6B]">
                  Tx: {selectedInvoice.transaction_ref}
                </p>
              </div>
            </div>

            {/* Itemized Table */}
            <div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 font-semibold text-gray-500 uppercase pb-2">
                    <th className="py-2">Description</th>
                    <th className="py-2 text-right">Rate</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-3">
                      <p className="font-bold text-gray-900">
                        {selectedInvoice.contract_title}
                      </p>
                      <p className="text-gray-500 text-[11px]">
                        {selectedInvoice.milestone_title || "Project Milestone Deliverable"}
                      </p>
                    </td>
                    <td className="py-3 text-right text-gray-600">100%</td>
                    <td className="py-3 text-right font-bold text-gray-900">
                      ${Number(selectedInvoice.amount).toLocaleString()} {selectedInvoice.currency || "USD"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-gray-500">
                      Workora Platform Escrow & Protection Fee (5% Included)
                    </td>
                    <td className="py-3 text-right text-gray-500">5.0%</td>
                    <td className="py-3 text-right text-gray-600 font-medium">
                      ${(Number(selectedInvoice.amount) * 0.05).toFixed(2)} {selectedInvoice.currency || "USD"}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="border-t-2 border-gray-900 pt-4 mt-4 flex items-center justify-between text-base">
                <div>
                  <span className="font-bold text-gray-900 block">Total Settled ({selectedInvoice.currency || "USD"})</span>
                  {currency !== (selectedInvoice.currency || "USD") && (
                    <span className="text-xs text-gray-500 font-normal">
                      Display estimate: {formatCurrency(selectedInvoice.amount, { fromCurrency: selectedInvoice.currency || "USD", notation: "standard" })}
                    </span>
                  )}
                </div>
                <span className="font-black text-xl text-[#1B3A6B]">
                  ${Number(selectedInvoice.amount).toLocaleString()} {selectedInvoice.currency || "USD"}
                </span>
              </div>
            </div>

            {/* Footer Trust Note */}
            <div className="pt-4 border-t border-gray-100 text-center text-[11px] text-gray-400">
              <p>
                This statement confirms electronic settlement under the Workora Platform Agreement.
              </p>
              <p className="mt-0.5">KrissDevHub Technologies • All rights reserved.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

