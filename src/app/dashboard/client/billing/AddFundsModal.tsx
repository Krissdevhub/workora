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
  Copy,
  Check,
  ExternalLink,
  Clock,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { createPaymentOrder, submitUtrVerification } from "@/app/actions/payments";
import { getCurrencySymbol } from "@/lib/currency";

interface AddFundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currency: string;
  currentBalance: number;
  depositFeePercentage?: number;
  onSuccess?: () => void;
}

export function AddFundsModal({
  isOpen,
  onClose,
  currency = "INR",
  currentBalance = 0,
  depositFeePercentage = 5.0,
  onSuccess,
}: AddFundsModalProps) {
  const isINR = currency === "INR";
  const defaultPresets = isINR ? [500, 1000, 2500, 5000] : [25, 50, 100, 250];

  const [amount, setAmount] = React.useState<string>(String(defaultPresets[1]));
  const [selectedProvider, setSelectedProvider] = React.useState<"manual_upi" | "razorpay">("manual_upi");
  const [loading, setLoading] = React.useState(false);
  const [createdOrder, setCreatedOrder] = React.useState<any | null>(null);

  // Verification form state
  const [utrNumber, setUtrNumber] = React.useState("");
  const [screenshotUrl, setScreenshotUrl] = React.useState("");
  const [clientNotes, setClientNotes] = React.useState("");
  const [submittingUtr, setSubmittingUtr] = React.useState(false);
  const [verificationSubmitted, setVerificationSubmitted] = React.useState(false);
  const [copiedUpi, setCopiedUpi] = React.useState(false);

  const numericAmount = parseFloat(amount) || 0;
  const currencySym = getCurrencySymbol(currency);

  // Configured platform fee calculation using minor-unit integer precision
  const platformFeePercentage = Number(depositFeePercentage ?? 5.0);
  const minorMultiplier = currency === "JPY" ? 1 : 100;
  const numericAmountMinor = Math.round(numericAmount * minorMultiplier);
  const platformFeeMinor = Math.round(numericAmountMinor * (platformFeePercentage / 100));
  const netWalletCreditMinor = Math.max(0, numericAmountMinor - platformFeeMinor);
  const platformFeeAmount = platformFeeMinor / minorMultiplier;
  const netWalletCreditAmount = netWalletCreditMinor / minorMultiplier;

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
        provider: selectedProvider,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      setCreatedOrder(res.data);
      toast.success(`Payment Request generated: ${res.data?.orderReference || "Created"}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to initialize payment request.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUpi = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUpi(true);
    toast.success("UPI ID copied to clipboard!");
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdOrder) return;

    const cleanUtr = utrNumber.trim();
    if (!cleanUtr || cleanUtr.length < 6) {
      toast.error("Please enter a valid 12-digit UTR or bank reference number.");
      return;
    }

    setSubmittingUtr(true);
    try {
      const res = await submitUtrVerification({
        orderReference: createdOrder.orderReference,
        utrNumber: cleanUtr,
        screenshotUrl: screenshotUrl.trim() || undefined,
        clientNotes: clientNotes.trim() || undefined,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      setVerificationSubmitted(true);
      toast.success("Payment details submitted! Our verification team will review your receipt shortly.");
      if (onSuccess) onSuccess();
    } catch (err: any) {
      toast.error(err.message || "Failed to submit verification details.");
    } finally {
      setSubmittingUtr(false);
    }
  };

  const handleReset = () => {
    setCreatedOrder(null);
    setUtrNumber("");
    setScreenshotUrl("");
    setClientNotes("");
    setVerificationSubmitted(false);
    onClose();
  };

  const upiIdToDisplay = createdOrder?.upiId || "weyvora@icici";
  const upiIntentUrl = createdOrder?.upiIntentUrl;
  const qrCodeImageUrl =
    createdOrder?.qrCodeUrl ||
    `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
      upiIntentUrl || `upi://pay?pa=${upiIdToDisplay}&pn=WEYVORA&am=${numericAmount}&cu=INR`
    )}`;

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
            Deposit cash into your WEYVORA wallet to immediately fund milestones. {platformFeePercentage}% platform fee is deducted upon verified wallet credit.
          </DialogDescription>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* STEP 1: AMOUNT INPUT & FEE CALCULATION */}
          {!createdOrder && (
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
                  Deposit Amount ({currency})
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
                      className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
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

              {/* 5% PLATFORM FEE & NET CREDIT BREAKDOWN */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Amount to Deposit:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {currencySym}{numericAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-amber-800">
                  <span>WEYVORA Platform Fee ({platformFeePercentage}%):</span>
                  <span className="font-mono font-bold text-amber-700">
                    -{currencySym}{platformFeeAmount.toFixed(2)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                  <span className="font-bold text-slate-900">Net Wallet Credit:</span>
                  <span className="text-base font-mono font-extrabold text-emerald-600">
                    +{currencySym}{netWalletCreditAmount.toFixed(2)}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Formula: <code>wallet_credit = payment_amount - {platformFeePercentage}% fee</code>. Minor units (paise) integer math with zero floating drift.
                </p>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedProvider("manual_upi")}
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                      selectedProvider === "manual_upi"
                        ? "border-[#1B3A6B] bg-blue-50/50 ring-2 ring-[#1B3A6B]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <QrCode className="w-5 h-5 text-[#1B3A6B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Manual UPI / QR</span>
                      <span className="text-[11px] text-emerald-700 font-semibold block">Active Rail • Instant QR</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedProvider("razorpay")}
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                      selectedProvider === "razorpay"
                        ? "border-[#1B3A6B] bg-blue-50/50 ring-2 ring-[#1B3A6B]"
                        : "border-slate-200 bg-white hover:border-slate-300 opacity-80"
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-[#1B3A6B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Razorpay Gateway</span>
                      <span className="text-[11px] text-amber-700 font-semibold block">Card / Netbanking (Sandbox)</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 block">Total to Pay</span>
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
                    className="bg-[#1B3A6B] hover:bg-[#142C52] text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Generating Request...
                      </>
                    ) : (
                      <>
                        Continue to Payment
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* STEP 2: COMPLETE PAYMENT & SUBMIT UTR */}
          {createdOrder && !verificationSubmitted && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-blue-700 font-mono block">Order Reference:</span>
                  <span className="font-mono font-bold text-slate-900 text-xs">
                    {createdOrder.orderReference}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-blue-700 font-mono block">Amount to Pay:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {currencySym}{Number(createdOrder.amount).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Manual UPI Payment Details Card */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-3">
                <span className="text-xs font-bold text-slate-900 block">
                  Scan QR code or Transfer via UPI
                </span>

                {/* QR Code */}
                <div className="inline-block p-2 bg-white rounded-xl border border-slate-200 shadow-xs">
                  <img
                    src={qrCodeImageUrl}
                    alt="WEYVORA Official UPI QR Code"
                    className="w-36 h-36 mx-auto object-contain"
                  />
                </div>

                {/* UPI ID Copy Field */}
                <div className="flex items-center justify-center gap-2 max-w-xs mx-auto">
                  <div className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-mono text-xs text-slate-900 font-semibold flex-1 truncate">
                    {upiIdToDisplay}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyUpi(upiIdToDisplay)}
                    className="shrink-0 text-xs h-8 cursor-pointer"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>

                {upiIntentUrl && (
                  <a
                    href={upiIntentUrl}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-700 font-semibold hover:underline"
                  >
                    Pay in UPI App (Mobile)
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* UTR Submission Form */}
              <form onSubmit={handleSubmitVerification} className="space-y-3 pt-1">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      Bank UTR / Transaction Reference (12 Digits) *
                    </label>
                    <span className="text-[10px] text-slate-500">From GPay/PhonePe/Bank</span>
                  </div>
                  <Input
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. 431092817291 or UPI/4310..."
                    required
                    className="text-xs font-mono font-bold uppercase tracking-wider"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Payment Screenshot URL (Optional)
                  </label>
                  <Input
                    value={screenshotUrl}
                    onChange={(e) => setScreenshotUrl(e.target.value)}
                    placeholder="https://... or image link"
                    className="text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Additional Notes (Optional)
                  </label>
                  <Input
                    value={clientNotes}
                    onChange={(e) => setClientNotes(e.target.value)}
                    placeholder="e.g. Sent from HDFC account ending in 8821"
                    className="text-xs"
                  />
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Audit Verification Notice:</strong> Our team verifies the actual payment receipt against authorized bank records before approving. Wallets are never credited solely on uploaded screenshots.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={handleReset} disabled={submittingUtr}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={submittingUtr || !utrNumber.trim()}
                    className="bg-[#1B3A6B] hover:bg-[#142C52] text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    {submittingUtr ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Submitting UTR...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Submit for Verification
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3: SUBMISSION RECEIPT & PENDING AUDIT STATUS */}
          {verificationSubmitted && (
            <div className="space-y-4 text-center py-2">
              <div className="w-14 h-14 bg-amber-50 rounded-full border-2 border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Clock className="w-7 h-7" />
              </div>

              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Payment Entered Verification
                </h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Ref: {createdOrder.orderReference}
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-left space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Reference:</span>
                  <span className="font-bold text-slate-900">{createdOrder.orderReference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Submitted UTR:</span>
                  <span className="font-bold text-blue-700">{utrNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Amount:</span>
                  <span className="font-bold text-slate-900">₹{Number(createdOrder.amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Platform Fee (5%):</span>
                  <span className="font-bold text-amber-700">-₹{Number(createdOrder.feeAmount || Math.round(createdOrder.amount * 0.05)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-slate-700 font-bold">Wallet Credit on Approval:</span>
                  <span className="font-extrabold text-emerald-600">+₹{Number(createdOrder.netAmount || (createdOrder.amount * 0.95)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-[10px]">
                    Pending Verification
                  </span>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 text-left flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Your payment has been logged in our verification queue. Our team will verify the actual credit against our bank records and release ₹{Number(createdOrder.netAmount || (createdOrder.amount * 0.95)).toFixed(2)} to your available balance.
                </p>
              </div>

              <div className="pt-2 flex justify-end">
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
