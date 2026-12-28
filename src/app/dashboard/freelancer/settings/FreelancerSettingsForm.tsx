"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Lock,
  Globe,
  DollarSign,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Bell,
  FileCheck2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  updateFreelancerSettings,
  updateFreelancerPassword,
  deactivateFreelancerAccount,
  submitIdentityVerification,
  updateFreelancerNotificationPreferences,
} from "@/app/actions/freelancer";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { TimezoneSelect } from "@/components/ui/TimezoneSelect";

interface FreelancerSettingsFormProps {
  email: string;
  fullName: string;
  country: string;
  timezone: string;
  currencyPreference: string;
  hourlyRate: number;
  identityStatus?: string;
  initialNotificationPreferences?: any;
}

export default function FreelancerSettingsForm({
  email,
  fullName: initialName,
  country: initialCountry,
  timezone: initialTz,
  currencyPreference: initialCurrency,
  hourlyRate: initialRate,
  identityStatus = "unverified",
  initialNotificationPreferences,
}: FreelancerSettingsFormProps) {
  const router = useRouter();
  const { setCurrency } = useCurrency();

  // General Settings State
  const [fullName, setFullName] = React.useState(initialName);
  const [country, setCountry] = React.useState(initialCountry || "");
  const [timezone, setTimezone] = React.useState(initialTz || "UTC");
  const [preferredCurrency, setPreferredCurrency] = React.useState(
    initialCurrency || "USD"
  );
  const [hourlyRate, setHourlyRate] = React.useState(
    initialRate ? String(initialRate) : "50"
  );
  const [generalLoading, setGeneralLoading] = React.useState(false);

  // Identity Verification State
  const [idStatus, setIdStatus] = React.useState(identityStatus);
  const [idDocType, setIdDocType] = React.useState("passport");
  const [idDocNumber, setIdDocNumber] = React.useState("");
  const [idLoading, setIdLoading] = React.useState(false);

  // Notification Preferences State
  const [notifPrefs, setNotifPrefs] = React.useState(
    initialNotificationPreferences || {
      email_new_proposal: true,
      email_proposal_accepted: true,
      email_new_message: true,
      email_milestone_update: true,
      email_assessment_complete: true,
      email_certificate_issued: true,
      push_new_proposal: true,
      push_new_message: true,
      push_milestone_update: true,
    }
  );
  const [notifLoading, setNotifLoading] = React.useState(false);

  // Password State
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordLoading, setPasswordLoading] = React.useState(false);

  // Deactivation Modal State
  const [deactivateModalOpen, setDeactivateModalOpen] = React.useState(false);
  const [deactivateConfirmText, setDeactivateConfirmText] = React.useState("");
  const [deactivating, setDeactivating] = React.useState(false);

  async function handleSaveGeneral(e: React.FormEvent) {
    e.preventDefault();
    setGeneralLoading(true);

    try {
      const res = await updateFreelancerSettings({
        fullName,
        country,
        timezone,
        preferredCurrency,
        hourlyRate: parseFloat(hourlyRate) || 0,
      });

      if (res?.error) {
        toast.error(res.error);
        return;
      }

      setCurrency(preferredCurrency);
      toast.success("Settings updated successfully.");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update settings.");
    } finally {
      setGeneralLoading(false);
    }
  }

  async function handleSubmitId(e: React.FormEvent) {
    e.preventDefault();
    if (!idDocNumber.trim()) {
      toast.error("Please enter your document ID number.");
      return;
    }

    setIdLoading(true);
    try {
      const res = await submitIdentityVerification(idDocType, idDocNumber.trim());
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(res.message);
        setIdStatus("pending");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit verification.");
    } finally {
      setIdLoading(false);
    }
  }

  async function handleSaveNotifications(e: React.FormEvent) {
    e.preventDefault();
    setNotifLoading(true);
    try {
      const res = await updateFreelancerNotificationPreferences(notifPrefs);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Notification preferences saved.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update notification preferences.");
    } finally {
      setNotifLoading(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await updateFreelancerPassword(newPassword);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Password updated successfully.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update password.");
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleDeactivate() {
    if (deactivateConfirmText !== "DEACTIVATE") {
      toast.error("Please type DEACTIVATE to confirm.");
      return;
    }

    setDeactivating(true);
    try {
      const res = await deactivateFreelancerAccount();
      if (res?.error) {
        toast.error(res.error);
        setDeactivating(false);
        return;
      }
      toast.success("Account deactivated.");
      router.push("/login");
    } catch (err: any) {
      toast.error(err?.message || "Failed to deactivate account.");
      setDeactivating(false);
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* General Settings */}
      <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
          <User className="h-5 w-5 text-[#1B3A6B]" />
          <h2 className="text-base font-bold text-gray-900">
            Freelancer Profile &amp; Preferences
          </h2>
        </div>

        <form onSubmit={handleSaveGeneral} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Account Email (Read-Only)
              </label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-gray-50 text-gray-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Legal Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-semibold"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Country of Residence
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Germany, India, United States"
                className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Primary Timezone
              </label>
              <TimezoneSelect
                value={timezone}
                onChange={(newTz) => setTimezone(newTz)}
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Preferred Display Currency
              </label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              >
                <option value="USD">USD ($) – United States Dollar</option>
                <option value="EUR">EUR (€) – Euro</option>
                <option value="GBP">GBP (£) – British Pound</option>
                <option value="INR">INR (₹) – Indian Rupee</option>
                <option value="CAD">CAD (C$) – Canadian Dollar</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Default Hourly Rate (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-gray-500 font-bold">$</span>
                <input
                  type="number"
                  min="5"
                  step="1"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 pl-7 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-mono font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={generalLoading}
            >
              {generalLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
                </>
              ) : (
                "Save Preferences"
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Identity Verification Architecture */}
      <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-[#1B3A6B]" />
            <h2 className="text-base font-bold text-gray-900">
              Identity &amp; KYC Verification
            </h2>
          </div>
          <Badge
            variant={
              idStatus === "verified"
                ? "green"
                : idStatus === "pending"
                ? "blue"
                : "outline"
            }
            size="sm"
          >
            {idStatus === "verified"
              ? "Verified Professional"
              : idStatus === "pending"
              ? "Verification Pending Review"
              : "Unverified"}
          </Badge>
        </div>

        {idStatus === "verified" ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
            <p>
              Your identity has been fully verified and attributed on the WEYVORA immutable ledger. You qualify for featured enterprise proposals and priority payouts.
            </p>
          </div>
        ) : idStatus === "pending" ? (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#1B3A6B] space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-4 w-4" />
              <span>Identity Verification Submitted</span>
            </div>
            <p className="text-[#4A4740] leading-relaxed">
              Your government ID details have been recorded in the WEYVORA database. Automated KYC verification via external provider (e.g. Sumsub / Persona) is <strong>PENDING CONFIGURATION</strong>. Once provider credentials are tied to the platform, your identity will be audited and issued a verified checkmark.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitId} className="space-y-4 text-xs max-w-lg">
            <p className="text-[#7A7670] leading-relaxed">
              Verified freelancers receive 3x more interview invitations and higher search placement. Submit your government ID details below. (Note: Automated biometric verification provider is <strong>PENDING CONFIGURATION</strong>; submissions are audited against platform compliance records).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Document Type *
                </label>
                <select
                  value={idDocType}
                  onChange={(e) => setIdDocType(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 bg-white"
                >
                  <option value="passport">Passport</option>
                  <option value="national_id">National ID Card</option>
                  <option value="drivers_license">Driver&apos;s License</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Document Identification # *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A9283182"
                  value={idDocNumber}
                  onChange={(e) => setIdDocNumber(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 font-mono uppercase"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={idLoading || !idDocNumber}
            >
              {idLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Submitting...
                </>
              ) : (
                "Submit Identity for Verification"
              )}
            </Button>
          </form>
        )}
      </div>

      {/* Notification Preferences */}
      <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
          <Bell className="h-5 w-5 text-[#1B3A6B]" />
          <h2 className="text-base font-bold text-gray-900">
            Notification Preferences
          </h2>
        </div>

        <form onSubmit={handleSaveNotifications} className="space-y-4 text-xs">
          <div className="space-y-3">
            {[
              { key: "email_new_proposal", label: "Email me when my proposal receives a client reply or invitation" },
              { key: "email_new_message", label: "Email me when a client sends a direct message" },
              { key: "email_milestone_update", label: "Email me when a milestone deliverable is approved or revised" },
              { key: "email_certificate_issued", label: "Email me when an assessment certificate is issued" },
              { key: "push_new_message", label: "Push notification for urgent milestone alerts" },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={!!notifPrefs[item.key]}
                  onChange={(e) =>
                    setNotifPrefs((prev: any) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-[#1B3A6B] focus:ring-[#1B3A6B]"
                />
                <span className="text-gray-800 font-medium">{item.label}</span>
              </label>
            ))}
          </div>

          <div className="pt-2">
            <Button type="submit" variant="secondary" size="sm" disabled={notifLoading}>
              {notifLoading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
              Save Notification Preferences
            </Button>
          </div>
        </form>
      </div>

      {/* Password & Security */}
      <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
          <Lock className="h-5 w-5 text-[#1B3A6B]" />
          <h2 className="text-base font-bold text-gray-900">
            Account Password &amp; Authentication
          </h2>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-4 text-xs max-w-md">
          <div>
            <label className="block font-semibold text-gray-700 mb-1">
              New Password (Min 8 chars)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
              required
            />
          </div>

          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={passwordLoading || !newPassword}
          >
            {passwordLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Updating...
              </>
            ) : (
              "Update Password"
            )}
          </Button>
        </form>
      </div>

      {/* Danger Zone: Account Deactivation */}
      <div className="card p-6 bg-red-50/50 border border-red-200 rounded-xl space-y-4">
        <div className="flex items-center gap-2 text-red-900">
          <AlertTriangle className="h-5 w-5 text-red-700" />
          <h2 className="text-base font-bold">Danger Zone: Account Deactivation</h2>
        </div>

        <p className="text-xs text-red-800 leading-relaxed max-w-xl">
          Deactivating your freelancer account will remove your public profile from the marketplace, cancel pending proposals, and revoke active sessions. Completed contracts, certificates, and earnings ledgers will be archived.
        </p>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setDeactivateModalOpen(true)}
          className="text-red-700 border-red-200 hover:bg-red-100 hover:border-red-300"
        >
          Deactivate Freelancer Account
        </Button>
      </div>

      {/* Deactivation Confirmation Modal */}
      {deactivateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-gray-200">
            <div className="flex items-center gap-2 text-red-900">
              <ShieldAlert className="h-6 w-6 text-red-600" />
              <h3 className="font-bold text-base">Confirm Account Deactivation</h3>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              This action will mark your account as suspended. Please type{" "}
              <strong className="text-red-700 font-mono">DEACTIVATE</strong> below to confirm.
            </p>

            <input
              type="text"
              value={deactivateConfirmText}
              onChange={(e) => setDeactivateConfirmText(e.target.value)}
              placeholder="Type DEACTIVATE"
              className="w-full text-xs border border-gray-300 rounded-lg p-2.5 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDeactivateModalOpen(false);
                  setDeactivateConfirmText("");
                }}
                disabled={deactivating}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleDeactivate}
                disabled={deactivateConfirmText !== "DEACTIVATE" || deactivating}
                className="bg-red-700 hover:bg-red-800 text-white"
              >
                {deactivating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Deactivating...
                  </>
                ) : (
                  "Permanently Deactivate"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
