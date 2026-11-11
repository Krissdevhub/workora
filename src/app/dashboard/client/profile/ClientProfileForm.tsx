"use client";

import * as React from "react";
import {
  Building2,
  User,
  Upload,
  CheckCircle2,
  ShieldCheck,
  Globe,
  MapPin,
  Clock,
  Phone,
  Mail,
  Linkedin,
  Sparkles,
  Loader2,
  Eye,
  Star,
  Briefcase,
} from "lucide-react";
import { updateClientProfile, uploadClientMedia } from "@/app/actions/client";
import { formatCurrency } from "@/lib/currency";
import { calculateClientProfileCompletion } from "@/lib/client-utils";
import { TimezoneSelect } from "@/components/ui/TimezoneSelect";

interface ClientProfileFormProps {
  initialProfile: any;
  initialMeta: any;
  email: string;
  stats?: {
    totalSpent: number;
    rating: string | null;
    reviewCount: number;
  };
  preferredCurrency?: string;
}

export default function ClientProfileForm({
  initialProfile,
  initialMeta,
  email,
  stats,
  preferredCurrency = "USD",
}: ClientProfileFormProps) {
  const [profile, setProfile] = React.useState(initialProfile);
  const [meta, setMeta] = React.useState(initialMeta);

  // Derived statistics (strict isolation: only client's actual spend and reviews, never hardcoded fallbacks)
  const totalSpent =
    stats?.totalSpent !== undefined
      ? stats.totalSpent
      : Number(profile?.total_spent ?? 0);

  const rating =
    stats?.rating !== undefined
      ? stats.rating
      : profile?.rating && Number(profile.rating) > 0
      ? Number(profile.rating).toFixed(2)
      : null;

  const reviewCount =
    stats?.reviewCount !== undefined
      ? stats.reviewCount
      : Number(profile?.review_count ?? 0);

  // Form State
  const [fullName, setFullName] = React.useState(profile?.full_name || "");
  const [companyName, setCompanyName] = React.useState(profile?.company_name || "");
  const [companyWebsite, setCompanyWebsite] = React.useState(profile?.company_website || "");
  const [companyDescription, setCompanyDescription] = React.useState(profile?.company_description || "");
  const [industry, setIndustry] = React.useState(profile?.industry || "Software & Technology");
  const [companySize, setCompanySize] = React.useState(profile?.company_size || "1-10 employees");
  const [country, setCountry] = React.useState(profile?.country || "");
  const [state, setState] = React.useState(meta?.state || "");
  const [city, setCity] = React.useState(meta?.city || "");
  const [address, setAddress] = React.useState(meta?.address || "");
  const [phone, setPhone] = React.useState(meta?.phone || "");
  const [timezone, setTimezone] = React.useState(profile?.timezone || "");
  const [linkedin, setLinkedin] = React.useState(meta?.linkedin || "");
  const [language, setLanguage] = React.useState(meta?.language || "English");

  const [avatarUrl, setAvatarUrl] = React.useState(profile?.avatar_url || "");
  const [logoUrl, setLogoUrl] = React.useState(meta?.logo_url || "");

  // Track explicitly modified/dirty fields to prevent unintended overwrites
  const [touchedFields, setTouchedFields] = React.useState<Set<string>>(new Set());

  const markTouched = React.useCallback((field: string) => {
    setTouchedFields((prev) => {
      if (prev.has(field)) return prev;
      const next = new Set(prev);
      next.add(field);
      return next;
    });
  }, []);

  React.useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
      if (!touchedFields.has("fullName")) setFullName(initialProfile.full_name || "");
      if (!touchedFields.has("companyName")) setCompanyName(initialProfile.company_name || "");
      if (!touchedFields.has("companyWebsite")) setCompanyWebsite(initialProfile.company_website || "");
      if (!touchedFields.has("companyDescription")) setCompanyDescription(initialProfile.company_description || "");
      if (!touchedFields.has("industry")) setIndustry(initialProfile.industry || "Software & Technology");
      if (!touchedFields.has("companySize")) setCompanySize(initialProfile.company_size || "1-10 employees");
      if (!touchedFields.has("country")) setCountry(initialProfile.country || "");
      if (!touchedFields.has("timezone")) setTimezone(initialProfile.timezone || "");
      setAvatarUrl(initialProfile.avatar_url || "");
    }
  }, [initialProfile]);

  React.useEffect(() => {
    if (initialMeta) {
      setMeta(initialMeta);
      if (!touchedFields.has("state")) setState(initialMeta.state || "");
      if (!touchedFields.has("city")) setCity(initialMeta.city || "");
      if (!touchedFields.has("address")) setAddress(initialMeta.address || "");
      if (!touchedFields.has("phone")) setPhone(initialMeta.phone || "");
      if (!touchedFields.has("linkedin")) setLinkedin(initialMeta.linkedin || "");
      if (!touchedFields.has("language")) setLanguage(initialMeta.language || "English");
      setLogoUrl(initialMeta.logo_url || "");
    }
  }, [initialMeta]);

  const [saving, setSaving] = React.useState(false);
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false);
  const [uploadingLogo, setUploadingLogo] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  // Calculate completion percentage using centralized single source of truth
  const completionScore = React.useMemo(() => {
    const effectiveMeta = { ...meta, phone };
    const effectiveProfile = {
      full_name: fullName,
      company_name: companyName,
      company_website: companyWebsite,
      company_description: companyDescription,
      industry,
      country,
      timezone,
    };
    return calculateClientProfileCompletion(effectiveProfile, effectiveMeta).score;
  }, [fullName, companyName, companyWebsite, companyDescription, industry, country, phone, timezone, meta]);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: "error", text: "Profile image must be less than 5MB." });
      return;
    }

    try {
      setUploadingAvatar(true);
      setMessage(null);
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadClientMedia(fd, "avatars");
      setAvatarUrl(res.url);
      setMessage({ type: "success", text: "Profile photo uploaded successfully!" });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to upload avatar." });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: "error", text: "Logo must be less than 5MB." });
      return;
    }

    try {
      setUploadingLogo(true);
      setMessage(null);
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadClientMedia(fd, "company-logos");
      setLogoUrl(res.url);
      setMessage({ type: "success", text: "Company logo uploaded successfully!" });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to upload logo." });
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await updateClientProfile({
        fullName,
        companyName,
        companyWebsite,
        companyDescription,
        industry,
        companySize,
        country,
        timezone,
        phone,
        state,
        city,
        address,
        linkedin,
        language,
        touchedFields: Array.from(touchedFields),
      });
      setTouchedFields(new Set());
      setMessage({ type: "success", text: "Profile updated successfully! All changes persisted." });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to update profile." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left 2 Cols: Form Sections */}
      <div className="lg:col-span-2 space-y-6">
        {/* Feedback Message */}
        {message && (
          <div
            className={`p-4 rounded-xl text-xs sm:text-sm font-medium border flex items-center justify-between ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            <span>{message.text}</span>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="text-xs underline hover:opacity-80"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Profile Completion Bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#1B3A6B]" />
              <span className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                Profile Strength
              </span>
            </div>
            <span className="text-xs font-bold text-[#1B3A6B]">
              {completionScore}% Completed
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className="h-2 rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${completionScore}%`,
                backgroundColor: completionScore > 80 ? "#10B981" : "#1B3A6B",
              }}
            />
          </div>
          <p className="text-[11px] text-gray-500 mt-2">
            Complete company information helps top-tier freelancers verify legitimate engineering opportunities.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Personal Representative */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
              <User className="h-4 w-4 text-[#1B3A6B]" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                Authorized Representative Details
              </h2>
            </div>

            {/* Profile Avatar Upload */}
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative h-20 w-20 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0 shadow-inner">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName || "Client Profile"}
                    className="h-full w-full object-cover"
                    onError={() => setAvatarUrl("")}
                  />
                ) : (
                  <User className="h-8 w-8 text-gray-400" />
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                )}
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 cursor-pointer shadow-xs transition-colors">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{avatarUrl ? "Change Photo" : "Upload Photo"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                  />
                </label>
                <p className="text-[11px] text-gray-400 mt-1">
                  JPG, PNG or WebP up to 5MB. Stored securely on Supabase Storage.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  id="fullName"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    markTouched("fullName");
                  }}
                  placeholder="e.g. Alex Morgan"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Account Email Address
                </label>
                <input
                  type="email"
                  name="accountEmail"
                  id="accountEmail"
                  autoComplete="email"
                  disabled
                  value={email}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 bg-gray-50 rounded-lg text-gray-500 cursor-not-allowed"
                />
                <span className="text-[10px] text-gray-400">
                  To change email, visit Account Settings &rarr; Security.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  id="phone"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    markTouched("phone");
                  }}
                  placeholder="e.g. +1 (555) 000-0000"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Preferred Time Zone
                </label>
                <TimezoneSelect
                  value={timezone}
                  onChange={(newTz) => {
                    setTimezone(newTz);
                    markTouched("timezone");
                  }}
                  id="timezone"
                  name="timezone"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Organization & Company Profile */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
              <Building2 className="h-4 w-4 text-[#1B3A6B]" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                Company &amp; Brand Presence
              </h2>
            </div>

            {/* Company Logo Upload */}
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative h-20 w-20 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0 p-2 shadow-inner">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Company Logo"
                    className="h-full w-full object-contain p-1"
                    onError={() => setLogoUrl("")}
                  />
                ) : (
                  <Building2 className="h-8 w-8 text-gray-400" />
                )}
                {uploadingLogo && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                )}
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 cursor-pointer shadow-xs transition-colors">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{logoUrl ? "Change Company Logo" : "Upload Company Logo"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                  />
                </label>
                <p className="text-[11px] text-gray-400 mt-1">
                  High-res PNG, JPG or SVG. Displayed on project postings and invoices.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Company Legal Name *
                </label>
                <input
                  type="text"
                  name="companyName"
                  id="companyName"
                  autoComplete="organization"
                  required
                  value={companyName}
                  onChange={(e) => {
                    setCompanyName(e.target.value);
                    markTouched("companyName");
                  }}
                  placeholder="e.g. Acme Corporation"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Official Website
                </label>
                <input
                  type="url"
                  name="companyWebsite"
                  id="companyWebsite"
                  autoComplete="url"
                  value={companyWebsite}
                  onChange={(e) => {
                    setCompanyWebsite(e.target.value);
                    markTouched("companyWebsite");
                  }}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Primary Industry
                </label>
                <select
                  name="industry"
                  id="industry"
                  value={industry}
                  onChange={(e) => {
                    setIndustry(e.target.value);
                    markTouched("industry");
                  }}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Software & Technology">Software &amp; Technology</option>
                  <option value="FinTech & Banking">FinTech &amp; Banking</option>
                  <option value="AI & Machine Learning">AI &amp; Machine Learning</option>
                  <option value="Healthcare & Life Sciences">Healthcare &amp; Life Sciences</option>
                  <option value="E-Commerce & Retail">E-Commerce &amp; Retail</option>
                  <option value="Media & Creative Agency">Media &amp; Creative Agency</option>
                  <option value="Consulting & Professional Services">Consulting &amp; Professional Services</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Company Scale / Size
                </label>
                <select
                  name="companySize"
                  id="companySize"
                  value={companySize}
                  onChange={(e) => {
                    setCompanySize(e.target.value);
                    markTouched("companySize");
                  }}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="1-10 employees">1-10 employees (Startup / Boutique)</option>
                  <option value="11-50 employees">11-50 employees (Growth Stage)</option>
                  <option value="51-200 employees">51-200 employees (Mid-Market)</option>
                  <option value="201-1000 employees">201-1000 employees (Enterprise)</option>
                  <option value="1000+ employees">1000+ employees (Global Enterprise)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Company Overview &amp; Mission
                </label>
                <textarea
                  rows={3}
                  name="companyDescription"
                  id="companyDescription"
                  value={companyDescription}
                  onChange={(e) => {
                    setCompanyDescription(e.target.value);
                    markTouched("companyDescription");
                  }}
                  placeholder="Describe your organization, products, engineering culture, and deliverables..."
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Country
                </label>
                <input
                  type="text"
                  name="country"
                  id="country"
                  autoComplete="country-name"
                  value={country}
                  onChange={(e) => {
                    setCountry(e.target.value);
                    markTouched("country");
                  }}
                  placeholder="e.g. United States, Germany, India"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  State / Province
                </label>
                <input
                  type="text"
                  name="state"
                  id="state"
                  autoComplete="address-level1"
                  value={state}
                  onChange={(e) => {
                    setState(e.target.value);
                    markTouched("state");
                  }}
                  placeholder="e.g. California, Ontario, Bavaria"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  name="city"
                  id="city"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    markTouched("city");
                  }}
                  placeholder="e.g. San Francisco, London, Berlin"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Business Street Address
                </label>
                <input
                  type="text"
                  name="address"
                  id="address"
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    markTouched("address");
                  }}
                  placeholder="e.g. 100 Main Street, Suite 400"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  LinkedIn Company Profile URL
                </label>
                <input
                  type="url"
                  name="linkedin"
                  id="linkedin"
                  value={linkedin}
                  onChange={(e) => {
                    setLinkedin(e.target.value);
                    markTouched("linkedin");
                  }}
                  placeholder="https://linkedin.com/company/your-company"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Primary Working Language
                </label>
                <input
                  type="text"
                  name="language"
                  id="language"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    markTouched("language");
                  }}
                  placeholder="e.g. English, Spanish, French"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Save Profile Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Right Col: Public Profile Preview Card */}
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs sticky top-6">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 mb-4 text-xs font-bold text-gray-900 uppercase tracking-wider">
            <Eye className="h-4 w-4 text-[#1B3A6B]" />
            <span>Public Profile Card (Talent View)</span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center font-bold text-blue-900 text-lg relative overflow-hidden shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName || "Client Avatar"}
                    className="h-full w-full object-cover"
                    onError={() => setAvatarUrl("")}
                  />
                ) : (
                  <span>{fullName ? fullName.trim().slice(0, 2).toUpperCase() : "CL"}</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-gray-900 truncate">
                    {companyName || "Organization Name Not Set"}
                  </h3>
                  <span title="Verified Client">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  </span>
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {fullName ? `${fullName} • ${industry}` : industry}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-100 text-xs text-gray-600">
              <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                <span className="block text-[10px] text-gray-400 uppercase font-semibold">Total Spent</span>
                <span className="font-bold text-gray-900 text-sm">
                  {formatCurrency(totalSpent, preferredCurrency || "USD")}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                <span className="block text-[10px] text-gray-400 uppercase font-semibold">Client Rating</span>
                <span className="font-bold text-gray-900 text-sm flex items-center gap-1">
                  <Star className={`h-3.5 w-3.5 ${reviewCount > 0 ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
                  {reviewCount > 0 && rating ? (
                    <span>
                      {rating} ({reviewCount})
                    </span>
                  ) : (
                    <span className="text-gray-500 font-medium text-xs">No reviews yet</span>
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-gray-400" />
                <span>{[city, state, country].filter(Boolean).join(", ") || "Location not specified"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-gray-400" />
                <span>{timezone || "Timezone not specified"}</span>
              </div>
              {companyWebsite && (
                <div className="flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 text-gray-400" />
                  <a href={companyWebsite} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline truncate">
                    {companyWebsite.replace(/^https?:\/\//, "")}
                  </a>
                </div>
              )}
            </div>

            <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-lg text-[11px] text-blue-900 leading-relaxed">
              <strong>Escrow Protection Active:</strong> Freelancers submitting proposals will see your verified payment record and prompt milestone releases.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
