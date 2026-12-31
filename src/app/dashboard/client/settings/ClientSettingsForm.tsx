"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Settings,
  Lock,
  Mail,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  KeyRound,
  Globe,
  DollarSign,
  Calendar,
} from "lucide-react";
import {
  updateGeneralSettings,
  updatePassword,
  requestEmailChange,
  deactivateClientAccount,
} from "@/app/actions/client";
import { signOut } from "@/app/actions/auth";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { TimezoneSelect } from "@/components/ui/TimezoneSelect";

interface ClientSettingsFormProps {
  email: string;
  fullName: string;
  timezone: string;
  meta: any;
}

export default function ClientSettingsForm({
  email,
  fullName: initialName,
  timezone: initialTz,
  meta,
}: ClientSettingsFormProps) {
  const router = useRouter();
  const { setCurrency } = useCurrency();

  // General Settings State
  const [fullName, setFullName] = React.useState(initialName);
  const [language, setLanguage] = React.useState(meta?.language || "English");
  const [timezone, setTimezone] = React.useState(initialTz);
  const [dateFormat, setDateFormat] = React.useState(meta?.date_format || "DD/MM/YYYY");
  const [currencyPreference, setCurrencyPreference] = React.useState(meta?.currency_preference || "USD");

  const [generalLoading, setGeneralLoading] = React.useState(false);
  const [generalMsg, setGeneralMsg] = React.useState<string | null>(null);

  // Password State
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordLoading, setPasswordLoading] = React.useState(false);
  const [passwordMsg, setPasswordMsg] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  // Email Change State
  const [newEmail, setNewEmail] = React.useState("");
  const [emailLoading, setEmailLoading] = React.useState(false);
  const [emailMsg, setEmailMsg] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  // Deactivation Modal State
  const [deactivateModalOpen, setDeactivateModalOpen] = React.useState(false);
  const [deactivateConfirmText, setDeactivateConfirmText] = React.useState("");
  const [deactivating, setDeactivating] = React.useState(false);

  async function handleConfirmDeactivation() {
    if (deactivateConfirmText !== "DEACTIVATE") return;
    setDeactivating(true);
    try {
      const res = await deactivateClientAccount();
      if (res?.error) {
        alert(res.error);
        setDeactivating(false);
      } else {
        window.location.href = "/login?deactivated=true";
      }
    } catch (err: any) {
      alert(err?.message || "Failed to deactivate account.");
      setDeactivating(false);
    }
  }

  // Password Strength Calculation
  const passwordStrength = React.useMemo(() => {
    if (!newPassword) return 0;
    let score = 0;
    if (newPassword.length >= 8) score += 25;
    if (newPassword.length >= 12) score += 25;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 25;
    if (/[0-9]/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword)) score += 25;
    return score;
  }, [newPassword]);

  const actionLockRef = React.useRef(false);

  async function handleSaveGeneral(e: React.FormEvent) {
    e.preventDefault();
    if (actionLockRef.current || generalLoading) return;
    if (!fullName.trim()) {
      setGeneralMsg("Please enter your full name.");
      return;
    }
    actionLockRef.current = true;
    setGeneralLoading(true);
    setGeneralMsg(null);
    try {
      await updateGeneralSettings({
        fullName: fullName.trim(),
        language,
        timezone,
        dateFormat,
        currencyPreference,
      });
      setCurrency(currencyPreference);
      setGeneralMsg("Preferences saved successfully. Global currency updated across your workspace.");
      router.refresh();
    } catch (err: any) {
      setGeneralMsg(err.message || "Failed to save settings.");
    } finally {
      actionLockRef.current = false;
      setGeneralLoading(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (actionLockRef.current || passwordLoading) return;
    setPasswordMsg(null);

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "New password and confirmation do not match." });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg({ type: "error", text: "Password must be at least 8 characters long." });
      return;
    }

    actionLockRef.current = true;
    setPasswordLoading(true);
    try {
      await updatePassword(newPassword);
      setPasswordMsg({ type: "success", text: "Password updated successfully. All other sessions will require the new password." });
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordMsg({ type: "error", text: err.message || "Failed to update password." });
    } finally {
      actionLockRef.current = false;
      setPasswordLoading(false);
    }
  }

  async function handleRequestEmail(e: React.FormEvent) {
    e.preventDefault();
    if (actionLockRef.current || emailLoading) return;
    setEmailMsg(null);

    if (!newEmail || !newEmail.includes("@")) {
      setEmailMsg({ type: "error", text: "Please enter a valid email address." });
      return;
    }

    actionLockRef.current = true;
    setEmailLoading(true);
    try {
      const res = await requestEmailChange(newEmail);
      setEmailMsg({ type: "success", text: res.message || "Verification request dispatched to new email address." });
      setNewEmail("");
    } catch (err: any) {
      setEmailMsg({ type: "error", text: err.message || "Failed to request email change." });
    } finally {
      actionLockRef.current = false;
      setEmailLoading(false);
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* ──────────────────────────────────────────────────
          SECTION A: GENERAL SETTINGS
      ────────────────────────────────────────────────── */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
          <Settings className="h-4 w-4 text-[#1B3A6B]" />
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
            General Account Preferences
          </h2>
        </div>

        {generalMsg && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-medium">
            {generalMsg}
          </div>
        )}

        <form onSubmit={handleSaveGeneral} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Account Holder Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Current Email (Read-Only)
            </label>
            <input
              type="text"
              disabled
              value={email}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 bg-gray-50 rounded-lg text-gray-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-gray-400" />
              <span>Preferred Communication Language</span>
            </label>
            <input
              type="text"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="e.g. English"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              <span>Date Format</span>
            </label>
            <select
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 04/11/2026)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 11/04/2026)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO Format)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5 text-gray-400" />
              <span>Default Currency</span>
            </label>
            <select
              value={currencyPreference}
              onChange={(e) => setCurrencyPreference(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="USD">USD ($) — United States Dollar</option>
              <option value="INR">INR (₹) — Indian Rupee</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
              <option value="CAD">CAD (CA$) — Canadian Dollar</option>
              <option value="AUD">AUD (A$) — Australian Dollar</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Timezone
            </label>
            <TimezoneSelect
              value={timezone}
              onChange={(newTz) => setTimezone(newTz)}
            />
          </div>

          <div className="sm:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              disabled={generalLoading}
              className="px-5 py-2 text-xs font-semibold text-white rounded-lg shadow-xs hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              {generalLoading ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </form>
      </section>

      {/* ──────────────────────────────────────────────────
          SECTION B: PASSWORD AND SECURITY
      ────────────────────────────────────────────────── */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
          <Lock className="h-4 w-4 text-[#1B3A6B]" />
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
            Password &amp; Authentication Security
          </h2>
        </div>

        {passwordMsg && (
          <div
            className={`p-3 rounded-lg text-xs font-medium border ${
              passwordMsg.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            {passwordMsg.text}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters with numbers & symbols"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Password Strength Indicator */}
          {newPassword && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-gray-500">
                <span>Strength</span>
                <span className="font-semibold">
                  {passwordStrength <= 25
                    ? "Weak"
                    : passwordStrength <= 50
                    ? "Fair"
                    : passwordStrength <= 75
                    ? "Good"
                    : "Strong"}
                </span>
              </div>
              <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    passwordStrength <= 25
                      ? "bg-red-500"
                      : passwordStrength <= 50
                      ? "bg-amber-500"
                      : passwordStrength <= 75
                      ? "bg-blue-600"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${passwordStrength}%` }}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={passwordLoading}
              className="px-5 py-2 text-xs font-semibold text-white rounded-lg shadow-xs hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              {passwordLoading ? "Updating Password..." : "Update Password"}
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-gray-900">Active Authentication Sessions</h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Sign out from all devices and invalidate current session cookies.
            </p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="w-full sm:w-auto px-3.5 py-2 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </form>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────
          SECTION C: SECURE EMAIL CHANGE
      ────────────────────────────────────────────────── */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
          <Mail className="h-4 w-4 text-[#1B3A6B]" />
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
            Primary Email Address Verification
          </h2>
        </div>

        {emailMsg && (
          <div
            className={`p-3 rounded-lg text-xs font-medium border ${
              emailMsg.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            {emailMsg.text}
          </div>
        )}

        <p className="text-xs text-gray-600">
          Changing your account email initiates a two-way email verification link via Supabase Auth.
        </p>

        <form onSubmit={handleRequestEmail} className="flex flex-col sm:flex-row items-center gap-3 max-w-lg">
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="Enter new email address..."
            className="w-full sm:flex-1 px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={emailLoading}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-gray-800 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            {emailLoading ? "Sending Link..." : "Request Email Change"}
          </button>
        </form>
      </section>

      {/* ──────────────────────────────────────────────────
          SECTION D: ACCOUNT RETENTION & DEACTIVATION
      ────────────────────────────────────────────────── */}
      <section className="bg-white rounded-xl border border-red-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-red-100">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <h2 className="text-sm font-bold text-red-900 uppercase tracking-wider">
            Account Deactivation &amp; Legal Retention Policy
          </h2>
        </div>

        <div className="p-4 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed">
          <strong>Enterprise Retention Guarantee:</strong> WEYVORA complies with standard corporate governance and tax regulations. Deactivating your client portal disables hiring and unpublishes projects, but historical contracts, invoices, and completed milestone records are permanently preserved and accessible for accounting audits.
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div>
            <h3 className="text-xs font-bold text-gray-900">Deactivate Client Account</h3>
            <p className="text-[11px] text-gray-500">
              Temporarily freeze your project postings and direct hire capabilities.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeactivateModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
          >
            Deactivate Account
          </button>
        </div>
      </section>

      {/* Deactivation Confirmation Modal */}
      {deactivateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl border border-gray-200">
            <div className="flex items-center gap-3 text-red-600">
              <ShieldAlert className="h-6 w-6" />
              <h3 className="text-base font-bold text-gray-900">Confirm Deactivation</h3>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              This action will close all open proposals and pause active listings. Type <strong>DEACTIVATE</strong> to confirm.
            </p>
            <input
              type="text"
              value={deactivateConfirmText}
              onChange={(e) => setDeactivateConfirmText(e.target.value)}
              placeholder="Type DEACTIVATE"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-red-500 font-mono"
            />
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setDeactivateModalOpen(false);
                  setDeactivateConfirmText("");
                }}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deactivateConfirmText !== "DEACTIVATE" || deactivating}
                onClick={handleConfirmDeactivation}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
              >
                {deactivating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Deactivating...
                  </>
                ) : (
                  "Confirm Deactivation"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

