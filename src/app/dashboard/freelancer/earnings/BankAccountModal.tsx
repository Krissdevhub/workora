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
import { Building2, ShieldCheck, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { addBankAccount } from "@/app/actions/bank-accounts";

interface BankAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function BankAccountModal({
  isOpen,
  onClose,
  onSuccess,
}: BankAccountModalProps) {
  const [holderName, setHolderName] = React.useState("");
  const [bankName, setBankName] = React.useState("");
  const [accountNumber, setAccountNumber] = React.useState("");
  const [confirmAccountNumber, setConfirmAccountNumber] = React.useState("");
  const [ifscCode, setIfscCode] = React.useState("");
  const [accountType, setAccountType] = React.useState<"savings" | "current">("savings");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!holderName || holderName.trim().length < 3) {
      toast.error("Please enter the legal account holder name.");
      return;
    }

    if (!accountNumber || accountNumber.length < 8) {
      toast.error("Account number must be at least 8 digits.");
      return;
    }

    if (accountNumber !== confirmAccountNumber) {
      toast.error("Account numbers do not match.");
      return;
    }

    if (!ifscCode || ifscCode.trim().length < 5) {
      toast.error("Please enter a valid IFSC / SWIFT code.");
      return;
    }

    setLoading(true);
    try {
      const res = await addBankAccount({
        accountHolderName: holderName,
        bankName: bankName || "Commercial Bank",
        accountNumber,
        ifscCode,
        accountType,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Bank account successfully linked and verified for payouts.");
      // Reset form
      setHolderName("");
      setBankName("");
      setAccountNumber("");
      setConfirmAccountNumber("");
      setIfscCode("");
      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      toast.error(err.message || "Failed to link bank account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-r from-blue-900 to-[#1B3A6B] text-white p-5">
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 bg-white/10 rounded-md">
              <Building2 className="w-4 h-4 text-emerald-400" />
            </span>
            <span className="text-xs uppercase tracking-wider text-blue-200 font-mono font-medium">
              Payout Beneficiary
            </span>
          </div>
          <DialogTitle className="text-lg font-bold text-white">
            Link Bank Account
          </DialogTitle>
          <DialogDescription className="text-xs text-blue-100/90 mt-0.5">
            Add direct bank transfer details for automated withdrawal disbursements.
          </DialogDescription>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Account Holder Full Name (as per Bank)
            </label>
            <Input
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="e.g. Marcus Vance"
              required
              className="text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Bank Name
            </label>
            <Input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. HDFC Bank, Chase, State Bank of India"
              required
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Account Number
              </label>
              <Input
                type="password"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="••••••••••••"
                required
                className="text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Confirm Account No.
              </label>
              <Input
                type="text"
                value={confirmAccountNumber}
                onChange={(e) => setConfirmAccountNumber(e.target.value)}
                placeholder="Confirm number"
                required
                className="text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                IFSC / SWIFT / Routing Code
              </label>
              <Input
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="HDFC0001234"
                required
                className="text-xs font-mono uppercase"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Account Type
              </label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as any)}
                className="w-full text-xs border border-slate-200 rounded-md p-2 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="savings">Savings Account</option>
                <option value="current">Current / Checking</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs text-emerald-900 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              Your banking credentials are protected by WEYVORA 256-bit bank-grade encryption. Account numbers are stored masked for maximum security.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={loading}
              className="bg-[#1B3A6B] hover:bg-[#142C52] text-white flex items-center gap-1.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Save & Link Account"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

