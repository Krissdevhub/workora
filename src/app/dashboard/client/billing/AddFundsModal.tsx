"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Wallet,
  CreditCard,
  QrCode,
  Building,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  ArrowRight,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { createPaymentOrder } from "@/app/actions/payments";
import { getCurrencySymbol } from "@/lib/currency";

interface AddFundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currency: string;
  currentBalance: number;
  onSuccess?: () => void;
}

export function AddFundsModal({
  isOpen,
  onClose,
  currency = "INR",
  currentBalance = 0,
  onSuccess,
}: AddFundsModalProps) {
  const isINR = currency === "INR";
  const defaultPresets = isINR ? [1000, 2500, 5000, 10000] : [50, 100, 250, 500];

  const [amount, setAmount] = React.useState<string>(String(defaultPresets[1]));
  const [paymentRail, setPaymentRail] = React.useState<"upi" | "card" | "netbanking" | "wire">("upi");
  const [loading, setLoading] = React.useState(false);
  const [createdOrder, setCreatedOrder] = React.useState<any | null>(null);

  const numericAmount = parseFloat(amount) || 0;
  const currencySym = getCurrencySymbol(currency);

  const handleSelectPreset = (presetVal: number) => {
    setAmount(String(presetVal));
  };

  const handleInitiateDeposit = async () => {
    if (numericAmount <= 0) {
      toast.error("Please enter a valid deposit amount greater than zero.");
      return;
    }

    setLoading(true);
    try {
      const res = await createPaymentOrder({
        amount: numericAmount,
        orderType: "wallet_deposit",
        currency: currency as any,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      setCreatedOrder(res.data);
      toast.success(`Payment Order generated: ${res.data?.orderReference || "Created"}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to initialize payment gateway order.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setCreatedOrder(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleReset()}>
      <DialogContent className="max-w-lg p-0 overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1B3A6B] to-[#0D2447] text-white p-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 bg-white/10 rounded-md">
              <Wallet className="w-4 h-4 text-emerald-400" />
            </span>
            <span className="text-xs uppercase tracking-wider text-blue-200 font-mono font-medium">
              Client Treasury
            </span>
          </div>
          <DialogTitle className="text-xl font-bold text-white">
            Add Funds to Client Wallet
          </DialogTitle>
          <DialogDescription className="text-xs text-blue-100/90 mt-1">
            Deposited funds remain securely held in your Workora wallet to immediately fund milestones with 0-wait settlement.
          </DialogDescription>
        </div>

        <div className="p-6 space-y-5">
          {!createdOrder ? (
            <>
              {/* Current Balance Indicator */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">
                    Current Wallet Balance
                  </span>
                  <span className="text-lg font-bold text-slate-900 font-mono">
                    {currencySym} {currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}
                  </span>
                </div>
                <Badge variant="blue" className="text-xs font-mono">
                  {currency} Wallet
                </Badge>
              </div>

              {/* Amount Input */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Select or Enter Deposit Amount ({currency})
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-sm font-bold text-slate-500">
                    {currencySym}
                  </span>
                  <Input
                    type="number"
                    min="1"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="pl-8 text-base font-mono font-bold text-slate-900 border-slate-300 focus:border-[#1B3A6B]"
                  />
                </div>

                {/* Preset Chips */}
                <div className="flex items-center gap-2 mt-2">
                  {defaultPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all ${
                        numericAmount === preset
                          ? "bg-[#1B3A6B] text-white border-[#1B3A6B] shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {currencySym}{preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Rail Selector */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setPaymentRail("upi")}
                    className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                      paymentRail === "upi"
                        ? "border-[#1B3A6B] bg-blue-50/50 ring-1 ring-[#1B3A6B]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <QrCode className="w-4 h-4 text-[#1B3A6B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">UPI / QR Code</span>
                      <span className="text-[11px] text-slate-500 block">Instant GPay / PhonePe / Paytm</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentRail("card")}
                    className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                      paymentRail === "card"
                        ? "border-[#1B3A6B] bg-blue-50/50 ring-1 ring-[#1B3A6B]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[#1B3A6B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Cards (Debit/Credit)</span>
                      <span className="text-[11px] text-slate-500 block">Visa, Mastercard, RuPay</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentRail("netbanking")}
                    className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                      paymentRail === "netbanking"
                        ? "border-[#1B3A6B] bg-blue-50/50 ring-1 ring-[#1B3A6B]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <Building className="w-4 h-4 text-[#1B3A6B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Net Banking</span>
                      <span className="text-[11px] text-slate-500 block">HDFC, ICICI, SBI, Axis, etc.</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentRail("wire")}
                    className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                      paymentRail === "wire"
                        ? "border-[#1B3A6B] bg-blue-50/50 ring-1 ring-[#1B3A6B]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Bank Wire / Escrow</span>
                      <span className="text-[11px] text-slate-500 block">RTGS/NEFT Corporate Wire</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Provider Status Callout */}
              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold block">Sandbox Onboarding Mode</span>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    KrissDevHub Technologies Razorpay business activation is currently being finalized. Payment orders generate double-entry ledger references with zero actual card billing.
                  </p>
                </div>
              </div>

              {/* Submit Action */}
              <div className="pt-2 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Deposit</span>
                  <span className="text-base font-bold text-slate-900 font-mono">
                    {currencySym} {numericAmount.toFixed(2)}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleInitiateDeposit}
                    disabled={loading || numericAmount <= 0}
                    className="bg-[#1B3A6B] hover:bg-[#142C52] text-white flex items-center gap-1.5"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Generating Order...
                      </>
                    ) : (
                      <>
                        Proceed to Deposit
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            /* Order Created & Sandbox Details */
            <div className="space-y-4">
              <div className="text-center py-3">
                <div className="w-12 h-12 bg-emerald-50 rounded-full border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-900">
                  Payment Order Generated
                </h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Ref: {createdOrder.orderReference}
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Reference:</span>
                  <span className="font-mono font-bold text-slate-900">{createdOrder.orderReference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {currencySym} {createdOrder.amount?.toFixed(2)} {createdOrder.currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Provider Status:</span>
                  <span className="font-mono text-amber-700 bg-amber-100 px-2 py-0.5 rounded font-semibold text-[10px]">
                    Sandbox / Provider Pending
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Target Wallet:</span>
                  <span className="font-semibold text-slate-900">Client Available Balance</span>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  When live Razorpay keys are connected, the Razorpay Standard Checkout popup will open automatically at this step. Webhook verification will settle funds into your double-entry wallet within 200ms.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="primary" size="sm" onClick={handleReset} className="bg-[#1B3A6B] text-white">
                  Done
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

