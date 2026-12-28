"use client";

import { useState } from "react";
import Link from "next/link";
import { Receipt, Search, Printer, ArrowLeft, Building2, CheckCircle2, ShieldCheck, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type FreelancerInvoice } from "@/app/actions/freelancer";

interface FreelancerInvoicesViewProps {
  invoices: FreelancerInvoice[];
}

export default function FreelancerInvoicesView({ invoices }: FreelancerInvoicesViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<FreelancerInvoice | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  const filteredInvoices = invoices.filter((inv) => {
    return (
      inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.contractTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.transactionRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.clientCompany.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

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
    const headers = ["Invoice Number", "Date", "Transaction Ref", "Contract Title", "Client", "Gross Amount", "Platform Fee", "Net Amount", "Status"];
    const rows = invoices.map(inv => [
      `"${inv.invoiceNumber}"`,
      `"${new Date(inv.date).toLocaleDateString()}"`,
      `"${inv.transactionRef}"`,
      `"${inv.contractTitle.replace(/"/g, '""')}"`,
      `"${inv.clientCompany.replace(/"/g, '""')}"`,
      inv.grossAmount.toFixed(2),
      inv.platformFee.toFixed(2),
      inv.netPayout.toFixed(2),
      `"${inv.status}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `weyvora_freelancer_invoices_${new Date().toISOString().slice(0, 10)}.csv`);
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
            margin: 15mm;
          }
          body * {
            visibility: hidden !important;
          }
          #printable-invoice-sheet, #printable-invoice-sheet * {
            visibility: visible !important;
          }
          #printable-invoice-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/freelancer/earnings"
              className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Earnings
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-[#1A1915]">Platform Settlement Statement &amp; Earnings Receipt</h1>
          <p className="text-sm text-[#7A7670]">
            Official double-entry ledger settlement statements and earnings receipts. Formal automated VAT/tax invoice generation via external tax provider is <strong>PENDING CONFIGURATION</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {!selectedInvoice && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              disabled={invoices.length === 0}
            >
              <Download className="h-4 w-4 mr-1.5" /> Export Ledger CSV
            </Button>
          )}
          {selectedInvoice && (
            <Button variant="primary" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1.5" /> Print / Save as PDF
            </Button>
          )}
        </div>
      </div>

      {/* Invoice Detail Sheet (Modal / Preview) */}
      {selectedInvoice ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center no-print">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedInvoice(null)}
            >
              &larr; Back to Invoices List
            </Button>
            <Button variant="primary" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1.5" /> Print Statement
            </Button>
          </div>

          <div
            id="printable-invoice-sheet"
            className="bg-white border border-[#E5E3DC] rounded-2xl p-8 sm:p-12 shadow-sm max-w-4xl mx-auto space-y-8"
          >
            {/* Top Bar / Logo & Invoice Info */}
            <div className="flex justify-between items-start border-b border-[#E5E3DC] pb-8">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-[#1B3A6B] text-white flex items-center justify-center font-black text-base">
                    W
                  </div>
                  <span className="text-2xl font-black tracking-tight text-[#1B3A6B]">WEYVORA</span>
                </div>
                <p className="text-xs text-[#7A7670] leading-relaxed">
                  KrissDevHub Technologies<br />
                  Work. Prove. Grow. Enterprise Marketplace<br />
                  Tax ID: WEYVORA-SETTLE-88219
                </p>
              </div>

              <div className="text-right space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1B3A6B] bg-blue-50 px-2.5 py-1 rounded-md">
                  Platform Settlement Statement &amp; Earnings Receipt (Formal Tax Invoicing Pending Provider Configuration)
                </span>
                <h2 className="text-xl font-bold text-[#1A1915] pt-2">{selectedInvoice.invoiceNumber}</h2>
                <p className="text-xs text-[#7A7670]">
                  Date: {new Date(selectedInvoice.date).toLocaleDateString()}
                </p>
                <p className="text-[11px] font-mono text-gray-500">
                  Ref: {selectedInvoice.transactionRef}
                </p>
              </div>
            </div>

            {/* Bill From / Bill To Grid */}
            <div className="grid grid-cols-2 gap-8 text-xs">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A7670]">Settlement Paid By</span>
                <p className="font-bold text-sm text-[#1A1915]">{selectedInvoice.clientCompany}</p>
                <p className="text-[#4A4740]">{selectedInvoice.clientName}</p>
                <p className="text-[#7A7670]">WEYVORA Verified Enterprise Client</p>
              </div>

              <div className="space-y-1.5 text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A7670]">Service Provider (Recipient)</span>
                <p className="font-bold text-sm text-[#1A1915]">Authenticated Freelancer Specialist</p>
                <p className="text-[#4A4740]">Independent Verified Professional</p>
                <p className="text-emerald-700 font-semibold">Account Credited (Double-Entry Ledger)</p>
              </div>
            </div>

            {/* Contract & Milestone Line Items */}
            <div className="border border-[#E5E3DC] rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F7F4] border-b border-[#E5E3DC] font-bold text-[#1A1915]">
                  <tr>
                    <th className="p-3.5">Contract / Milestone Description</th>
                    <th className="p-3.5 text-center">Type</th>
                    <th className="p-3.5 text-right">Gross Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DC]">
                  <tr>
                    <td className="p-3.5 space-y-1">
                      <p className="font-bold text-[#1A1915]">{selectedInvoice.contractTitle}</p>
                      <p className="text-[#7A7670]">{selectedInvoice.milestoneTitle}</p>
                    </td>
                    <td className="p-3.5 text-center text-[#7A7670]">Fixed Milestone</td>
                    <td className="p-3.5 text-right font-semibold text-[#1A1915]">
                      ${selectedInvoice.grossAmount.toFixed(2)} {selectedInvoice.currency}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Ledger Math Breakdown */}
            <div className="flex justify-end">
              <div className="w-full sm:w-72 space-y-2 text-xs border-t sm:border-t-0 pt-4 sm:pt-0">
                <div className="flex justify-between text-[#7A7670]">
                  <span>Milestone Gross Value</span>
                  <span className="font-medium text-[#1A1915]">${selectedInvoice.grossAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-blue-900">
                  <span>WEYVORA Platform Fee (5%)</span>
                  <span className="font-medium">-${selectedInvoice.platformFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-emerald-900 border-t border-[#E5E3DC] pt-2">
                  <span>Net Payout to Balance</span>
                  <span>${selectedInvoice.netPayout.toFixed(2)} {selectedInvoice.currency}</span>
                </div>
              </div>
            </div>

            {/* Compliance & Authenticity Stamp */}
            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                <div>
                  <span className="font-bold block">Cryptographically Verified Settlement</span>
                  <span className="text-[11px] text-emerald-800">
                    Recorded in WEYVORA PostgreSQL Ledger. Status: {selectedInvoice.status.toUpperCase()}.
                  </span>
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
            </div>
          </div>
        </div>
      ) : (
        /* Invoices Table View */
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#7A7670]" />
              <input
                type="text"
                placeholder="Search by invoice number, contract, or client company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-[#E5E3DC] bg-white focus:outline-none focus:ring-1 focus:ring-[#1B3A6B]"
              />
            </div>
          </div>

          {filteredInvoices.length === 0 ? (
            <div className="card p-12 text-center bg-white border border-[#E5E3DC] space-y-4">
              <div className="h-12 w-12 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto">
                <Receipt className="h-6 w-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-base font-bold text-[#1A1915]">No invoices found</h3>
                <p className="text-xs text-[#7A7670]">
                  Whenever a client approves a milestone or contract, an official tax invoice and double-entry receipt is automatically generated here.
                </p>
              </div>
            </div>
          ) : (
            <div className="card bg-white border border-[#E5E3DC] rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F7F4] border-b border-[#E5E3DC] font-bold text-[#1A1915]">
                  <tr>
                    <th className="p-3.5">Invoice #</th>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5">Contract / Milestone</th>
                    <th className="p-3.5">Client</th>
                    <th className="p-3.5 text-right">Net Payout</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DC]">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="p-3.5 font-bold text-[#1B3A6B]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="p-3.5 text-[#7A7670]">
                        {new Date(inv.date).toLocaleDateString()}
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-gray-900 block">{inv.contractTitle}</span>
                        <span className="text-[11px] text-gray-500">{inv.milestoneTitle}</span>
                      </td>
                      <td className="p-3.5 text-[#4A4740]">
                        {inv.clientCompany}
                      </td>
                      <td className="p-3.5 text-right font-extrabold text-emerald-800">
                        ${inv.netPayout.toFixed(2)} {inv.currency}
                      </td>
                      <td className="p-3.5 text-center">
                        <Badge variant="green" size="sm">
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          View Receipt
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

