"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, Save, CheckCircle, AlertTriangle, Percent, DollarSign, Power, Sliders } from "lucide-react";
import { updateAdminPlatformSetting } from "@/app/actions/super-admin";

interface PlatformSettingsClientViewProps {
  settings: any[];
}

export function PlatformSettingsClientView({ settings }: PlatformSettingsClientViewProps) {
  const router = useRouter();

  // Find standard platform settings
  const findVal = (key: string, fallback: string = "") => {
    const s = settings.find((item) => item.key === key);
    return s?.value || fallback;
  };

  const [commissionRate, setCommissionRate] = useState(findVal("commission_rate", "0.05"));
  const [minBudget, setMinBudget] = useState(findVal("min_project_budget", "5"));
  const [maxBudget, setMaxBudget] = useState(findVal("max_project_budget", "1000000"));
  const [minWithdrawal, setMinWithdrawal] = useState(findVal("min_withdrawal", "50"));
  const [maintenanceMode, setMaintenanceMode] = useState(findVal("maintenance_mode", "false"));
  const [paymentsEnabled, setPaymentsEnabled] = useState(findVal("payment_enabled", "false"));

  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      await Promise.all([
        updateAdminPlatformSetting("commission_rate", commissionRate, null, "Platform commission rate (e.g. 0.05 for 5%)"),
        updateAdminPlatformSetting("min_project_budget", minBudget, null, "Minimum project budget in USD"),
        updateAdminPlatformSetting("max_project_budget", maxBudget, null, "Maximum project budget in USD"),
        updateAdminPlatformSetting("min_withdrawal", minWithdrawal, null, "Minimum withdrawal amount in USD"),
        updateAdminPlatformSetting("maintenance_mode", maintenanceMode, null, "Platform maintenance mode switch"),
        updateAdminPlatformSetting("payment_enabled", paymentsEnabled, null, "Live payment gateway status switch"),
      ]);

      setSuccessMsg("Platform settings successfully committed to Supabase and recorded in audit log.");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update platform settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
            System Parameters
          </span>
        </div>
        <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <Sliders className="h-6 w-6 text-blue-400" />
          Global Platform Configuration
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Tune marketplace commission percentages, budget boundaries, withdrawal parameters, and emergency kill switches.
        </p>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs font-medium text-emerald-300 flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800 text-xs font-medium text-rose-300 flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 space-y-6">
        {/* Marketplace Financial Parameters */}
        <div>
          <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider border-b border-slate-800 pb-2 mb-4 font-mono text-[11px]">
            Marketplace Financial Rules & Thresholds
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Platform Commission Rate
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(e.target.value)}
                  placeholder="0.05"
                  className="w-full pl-3 pr-8 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono font-bold text-white focus:outline-none focus:border-blue-500"
                />
                <Percent className="absolute right-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              </div>
              <p className="text-[10px] text-slate-500 mt-1 font-mono">Current standard: 0.05 (5.00% retained platform fee)</p>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Minimum Withdrawal Threshold (USD)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={minWithdrawal}
                  onChange={(e) => setMinWithdrawal(e.target.value)}
                  placeholder="50"
                  className="w-full pl-7 pr-3 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono font-bold text-white focus:outline-none focus:border-blue-500"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-bold">$</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1 font-mono">Minimum balance required for withdrawal</p>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Minimum Project Budget (USD)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={minBudget}
                  onChange={(e) => setMinBudget(e.target.value)}
                  className="w-full pl-7 pr-3 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono font-bold text-white focus:outline-none focus:border-blue-500"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-bold">$</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Maximum Project Budget (USD)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="w-full pl-7 pr-3 py-2 bg-[#070B14] border border-slate-800 rounded-lg text-xs font-mono font-bold text-white focus:outline-none focus:border-blue-500"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-bold">$</span>
              </div>
            </div>
          </div>
        </div>

        {/* Operational Switches */}
        <div>
          <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider border-b border-slate-800 pb-2 mb-4 font-mono text-[11px]">
            System Operational Switches & Circuit Breakers
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-800 bg-[#070B14] flex items-center justify-between">
              <div>
                <span className="font-semibold text-xs text-white block">
                  Maintenance Mode
                </span>
                <span className="text-[10px] text-slate-400">
                  Suspends marketplace actions for scheduled upgrades
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMaintenanceMode(maintenanceMode === "true" ? "false" : "true")}
                className={`px-3 py-1 rounded text-[10px] font-mono uppercase font-bold transition-colors ${
                  maintenanceMode === "true"
                    ? "bg-rose-600 text-white"
                    : "bg-slate-800 text-slate-400 border border-slate-700"
                }`}
              >
                {maintenanceMode === "true" ? "ENABLED" : "DISABLED"}
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-[#070B14] flex items-center justify-between">
              <div>
                <span className="font-semibold text-xs text-white block">
                  Payment Processing Engine
                </span>
                <span className="text-[10px] text-slate-400">
                  Global payment gateways production lock switch
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPaymentsEnabled(paymentsEnabled === "true" ? "false" : "true")}
                className={`px-3 py-1 rounded text-[10px] font-mono uppercase font-bold transition-colors ${
                  paymentsEnabled === "true"
                    ? "bg-emerald-600 text-white"
                    : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                }`}
              >
                {paymentsEnabled === "true" ? "ACTIVE" : "SANDBOX LOCKED"}
              </button>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2 flex justify-end border-t border-slate-800">
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors flex items-center gap-2"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? "Saving..." : "Save Platform Configuration"}
          </button>
        </div>
      </form>
    </div>
  );
}
