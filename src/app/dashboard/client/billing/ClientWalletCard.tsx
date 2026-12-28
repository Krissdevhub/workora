"use client";

import * as React from "react";
import { Wallet, PlusCircle, ShieldCheck, ArrowDownRight, ArrowUpRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AddFundsModal } from "./AddFundsModal";
import { getCurrencySymbol } from "@/lib/currency";

interface ClientWalletCardProps {
  walletEnabled?: boolean;
  availableBalance: number;
  reservedEscrow: number;
  totalDeposited: number;
  totalPlatformFees?: number;
  totalSpent: number;
  depositFeePercentage?: number;
  currency: string;
  isFrozen?: boolean;
}

export function ClientWalletCard({
  walletEnabled = false,
  availableBalance,
  reservedEscrow,
  totalDeposited,
  totalPlatformFees = 0,
  totalSpent,
  depositFeePercentage = 5.0,
  currency = "INR",
  isFrozen = false,
}: ClientWalletCardProps) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const currencySym = getCurrencySymbol(currency);

  return (
    <>
      <div className="bg-gradient-to-br from-slate-900 via-[#1B3A6B] to-slate-900 text-white rounded-2xl p-6 sm:p-7 shadow-md border border-slate-700/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-emerald-400">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  WEYVORA Client Wallet
                </h2>
                <Badge variant="blue" className="bg-white/15 text-blue-200 border-white/20 font-mono text-[10px]">
                  {currency} Ledger
                </Badge>
                {isFrozen && (
                  <Badge variant="red" className="flex items-center gap-1 text-[10px]">
                    <Lock className="w-3 h-3" /> Payouts Frozen
                  </Badge>
                )}
              </div>
              <p className="text-xs text-blue-200/80 mt-0.5">
                {walletEnabled
                  ? "Double-entry escrow vault for instant milestone funding with zero disbursement delay"
                  : "Escrow, multi-currency wallet settlement, and payment protection — Coming soon"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {walletEnabled ? (
              <Button
                onClick={() => setModalOpen(true)}
                size="sm"
                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm px-4 py-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Add Funds to Wallet
              </Button>
            ) : (
              <Badge variant="amber" className="bg-amber-400/20 text-amber-200 border-amber-400/40 font-semibold text-[11px] px-3 py-1">
                Escrow &amp; Top-Up Coming soon
              </Badge>
            )}
          </div>
        </div>

        {/* 5 Financial Sub-metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 pt-6">
          <div>
            <span className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider block">
              Available Cash Balance
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
                {currencySym} {availableBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[10px] text-emerald-400 font-medium block mt-0.5">
              Net funds ready to deploy
            </span>
          </div>

          <div>
            <span className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider block">
              Reserved in Escrow
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-300">
                {currencySym} {reservedEscrow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[10px] text-blue-200/70 font-medium flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              Locked in active milestones
            </span>
          </div>

          <div>
            <span className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider block">
              Total Deposits
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-slate-300">
                {currencySym} {totalDeposited.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
              Gross inbound transfers
            </span>
          </div>

          <div>
            <span className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider block">
              Platform Fees Paid ({depositFeePercentage}%)
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-amber-300">
                {currencySym} {totalPlatformFees.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[10px] text-amber-200/70 font-medium block mt-0.5">
              {depositFeePercentage}% top-up fee retained
            </span>
          </div>

          <div>
            <span className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider block">
              Total Spent
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-slate-300">
                {currencySym} {totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
              Released to freelancers
            </span>
          </div>
        </div>
      </div>

      {walletEnabled && (
        <AddFundsModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          currency={currency}
          currentBalance={availableBalance}
          depositFeePercentage={depositFeePercentage}
        />
      )}
    </>
  );
}

