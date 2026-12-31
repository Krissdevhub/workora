"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Briefcase,
  Globe,
  Building2,
  Users,
  Target,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Upload,
  Lock,
  FileText,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import {
  updateClientProfile,
  completeOnboarding,
  getClientOnboardingData,
  uploadOnboardingAvatar,
  uploadOnboardingVerificationDoc,
  removeOnboardingVerificationDoc,
} from "@/app/actions/profile";
import {
  CLIENT_COMPANY_SIZE_OPTIONS,
  CLIENT_INDUSTRY_OPTIONS,
  normalizeClientCompanySize,
  normalizeClientIndustry,
} from "@/lib/client-utils";
import { TimezoneSelect } from "@/components/ui/TimezoneSelect";
import { useTimezoneDetector } from "@/lib/timezone/useTimezoneDetector";

export default function ClientOnboardingWizard() {
  const router = useRouter();

  const [step, setStep] = React.useState(1);
  const totalSteps = 9;
  const progressPercent = Math.round((step / totalSteps) * 100);

  // Form State across all 9 steps
  const [formData, setFormData] = React.useState({
    fullName: "",
    avatarUrl: "",
    gender: "male" as "male" | "female",
    companyName: "",
    companyWebsite: "",
    industry: "Software & Technology",
    companySize: "11-50 employees",
    phone: "",
    hiringRequirements: "",
    country: "United States",
    timezone: "",
    businessDocUploaded: false,
    uploadedDocName: "",
    uploadedDocSize: "",
  });

  const [saving, setSaving] = React.useState(false);
  const submitLockRef = React.useRef(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null);

  // Load existing client onboarding data to preserve previous preferences
  React.useEffect(() => {
    async function loadClientData() {
      try {
        const data = await getClientOnboardingData();
        if (data) {
          setFormData((prev) => ({
            ...prev,
            fullName: data.fullName || prev.fullName,
            companyName: data.companyName || prev.companyName,
            companyWebsite: data.companyWebsite || prev.companyWebsite,
            industry: data.industry ? normalizeClientIndustry(data.industry) : prev.industry,
            companySize: data.companySize ? normalizeClientCompanySize(data.companySize) : prev.companySize,
            phone: data.phone || prev.phone,
            hiringRequirements: data.hiringRequirements || prev.hiringRequirements,
            country: data.country || prev.country,
            timezone: data.timezone || prev.timezone,
            businessDocUploaded: Boolean(data.businessDocUploaded),
            uploadedDocName: data.uploadedDocName || prev.uploadedDocName,
            uploadedDocSize: data.uploadedDocSize || prev.uploadedDocSize,
          }));
          if (data.currentStep && data.currentStep > 1 && data.currentStep <= totalSteps) {
            setStep(data.currentStep);
          }
        }
      } catch (err) {
        console.error("Failed to load client onboarding data:", err);
      }
    }
    loadClientData();
  }, [totalSteps]);

  // Timezone auto-detection with Geolocation + IP fallback + preference preservation
  const {
    detecting: tzDetecting,
    detectedTimezone,
    detectedLocation,
    permissionDenied: tzPermissionDenied,
    hasExistingPreference: hasExistingTzPreference,
    markUserModified: markTzUserModified,
    reDetect: reDetectTz,
  } = useTimezoneDetector({
    initialTimezone: formData.timezone,
    onDetect: (detectedTz) => {
      setFormData((prev) => {
        if (prev.timezone) return prev; // Preserve user's existing preference
        return { ...prev, timezone: detectedTz };
      });
    },
  });

  function handleChange(field: string, value: string | boolean) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  // Handle avatar photo selection from local disk and upload directly to Supabase Storage
  async function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Avatar size exceeds 5MB limit. Please choose a smaller image.");
      return;
    }

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadOnboardingAvatar(fd);
      if (res?.url) {
        setFormData((prev) => ({ ...prev, avatarUrl: res.url as string }));
        toast.success("Profile photo uploaded successfully!");
        return;
      }
      if (res?.error && file.size > 150 * 1024) {
        toast.error(res.error);
        return;
      }
    } catch {
      // Fallback below for small local previews
    }

    if (file.size <= 150 * 1024) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const dataUrl = uploadEvent.target?.result as string;
        setFormData((prev) => ({ ...prev, avatarUrl: dataUrl }));
        toast.success("Profile photo loaded successfully!");
      };
      reader.readAsDataURL(file);
    } else {
      toast.error("Could not upload photo. Please try a smaller image (under 150KB) or upload from Company Profile later.");
    }
  }

  // Real native file picker handler — uploads straight to Supabase Storage verification-docs
  async function uploadClientVerificationFile(file: File) {
    if (file.size > 15 * 1024 * 1024) {
      toast.error("File size exceeds 15MB limit. Please choose a smaller file.");
      return;
    }

    submitLockRef.current = true;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadOnboardingVerificationDoc(fd, "client");
      if (res?.error || !res?.doc) {
        toast.error(res?.error || "Failed to upload business document.");
        return;
      }
      setFormData((prev) => ({
        ...prev,
        businessDocUploaded: true,
        uploadedDocName: res.doc.fileName,
        uploadedDocSize: res.doc.fileSize,
      }));
      toast.success(`Uploaded securely: ${res.doc.fileName} (${res.doc.fileSize})`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload business document.");
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadClientVerificationFile(file);
  }

  async function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadClientVerificationFile(file);
  }



  async function handleNext() {
    if (submitLockRef.current || saving) return;

    // Validation per step
    if (step === 1 && !formData.fullName.trim()) {
      toast.error("Please enter your legal name");
      return;
    }
    if (step === 2 && !formData.companyName.trim()) {
      toast.error("Please enter your company or brand name");
      return;
    }
    if (step === 7) {
      if (!formData.country) {
        toast.error("Please select your country of operation");
        return;
      }
      if (!formData.timezone) {
        toast.error("Please select your primary timezone");
        return;
      }
    }
    if ((step === 8 || step === totalSteps) && !formData.businessDocUploaded) {
      toast.error("Business verification document is required. Please upload a document to continue.");
      return;
    }

    submitLockRef.current = true;
    setSaving(true);
    try {
      const profilePayload: Record<string, unknown> = {
        full_name: formData.fullName,
        gender: formData.gender,
        phone: formData.phone,
        company_name: formData.companyName,
        company_website: formData.companyWebsite,
        industry: normalizeClientIndustry(formData.industry),
        company_size: normalizeClientCompanySize(formData.companySize),
        company_description: formData.hiringRequirements,
        hiring_requirements: formData.hiringRequirements,
        country: formData.country,
        timezone: formData.timezone,
      };
      if (
        formData.avatarUrl &&
        (!formData.avatarUrl.startsWith("data:") || formData.avatarUrl.length < 200_000)
      ) {
        profilePayload.avatar_url = formData.avatarUrl;
      }

      const saveRes = await updateClientProfile(
        step < totalSteps ? step + 1 : totalSteps,
        profilePayload
      );
      if (saveRes?.error) {
        toast.error(saveRes.error);
        return;
      }
      if (saveRes?.avatarUrl && formData.avatarUrl.startsWith("data:")) {
        setFormData((prev) => ({ ...prev, avatarUrl: saveRes.avatarUrl as string }));
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to save your onboarding progress. Please try again.");
      return;
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }

    if (step < totalSteps) {
      setStep((prev) => prev + 1);
    } else {
      // Final step: Complete onboarding
      submitLockRef.current = true;
      setSaving(true);
      try {
        const res = await completeOnboarding("client");
        if (res?.error) {
          toast.error(res.error);
        } else {
          toast.success("Profile submitted! We are reviewing your details and will notify you soon.");
          // Use hard redirect to bypass client router cache and guarantee fresh session
          window.location.href = "/pending-review";
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to submit profile for review.");
      } finally {
        submitLockRef.current = false;
        setSaving(false);
      }
    }
  }

  function handleBack() {
    if (step > 1) {
      setStep((prev) => prev - 1);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      {/* Hidden Native File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
        className="hidden"
      />

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Top Header & Lock Banner */}
        <div className="p-4 bg-white border border-gray-200 rounded-xl shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="h-8 w-8 rounded-lg text-white flex items-center justify-center font-bold text-sm shrink-0"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-gray-900 block">
                Client Profile Setup
              </span>
              <span className="text-[11px] text-gray-500">
                Step {step} of {totalSteps}: Complete setup to access hiring
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full">
              {progressPercent}% Complete
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%`, backgroundColor: "#1B3A6B" }}
          />
        </div>

        {/* Wizard Form Container */}
        <div className="p-8 bg-white border border-gray-200 rounded-xl shadow-xs">
          {/* STEP 1: Name, Avatar & Gender */}
          {step === 1 && (
            <div className="space-y-6">
              {/* Hidden Native File Input for Avatar */}
              <input
                type="file"
                ref={avatarInputRef}
                onChange={handleAvatarSelect}
                accept="image/*"
                className="hidden"
              />

              <div>
                <Badge variant="blue" size="sm">Step 1 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  What is your full legal name &amp; profile photo?
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Your identity and avatar will be displayed in the global navbar and on your hiring contracts.
                </p>
              </div>

              <div>
                <label className="label label-required">Full Legal Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="input"
                  autoFocus
                />
              </div>

              <div>
                <label className="label">Phone Number (Optional)</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="input"
                />
              </div>

              {/* Profile Photo / Avatar Picker */}
              <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3">
                <label className="block text-xs font-semibold text-gray-800">
                  Profile Photo / Avatar
                </label>
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    {formData.avatarUrl ? (
                      <img
                        src={formData.avatarUrl}
                        alt="Profile preview"
                        className="h-16 w-16 rounded-full object-cover border-2 border-blue-600 shadow-xs"
                      />
                    ) : formData.gender === "female" ? (
                      <div className="h-16 w-16 rounded-full bg-[#831843] flex items-center justify-center text-white shadow-xs border-2 border-pink-200">
                        <svg viewBox="0 0 36 36" fill="none" className="h-14 w-14">
                          <circle cx="18" cy="18" r="18" fill="#831843" />
                          <path d="M11 15C11 10 14 6 18 6C22 6 25 10 25 15C25 19 24 23 23 25C21 21 20 18 18 18C16 18 15 21 13 25C12 23 11 19 11 15Z" fill="#4A044E" />
                          <circle cx="18" cy="13.5" r="5.5" fill="#FDF2F8" />
                          <path d="M12.5 12.5C14 9.5 17 8 20 8C23 8 23.5 10 24 12C22 10.5 19 10 17 11C15 12 13 13 12.5 12.5Z" fill="#4A044E" />
                          <path d="M9 29C9 24 13 21 18 21C23 21 27 24 27 29" fill="#BE185D" />
                          <path d="M15.5 21L18 24.5L20.5 21" fill="#FDF2F8" />
                        </svg>
                      </div>
                    ) : (
                      <div className="h-16 w-16 rounded-full bg-[#1B3A6B] flex items-center justify-center text-white shadow-xs border-2 border-blue-200">
                        <svg viewBox="0 0 36 36" fill="none" className="h-14 w-14">
                          <circle cx="18" cy="18" r="18" fill="#1B3A6B" />
                          <circle cx="18" cy="13" r="6" fill="#F8FAFC" />
                          <path d="M12 12C12 9.5 14.5 7 18 7C21.5 7 24 9.5 24 12C24 12.5 23.5 13 22 12C20 10.5 16 10.5 14 12C12.5 13 12 12.5 12 12Z" fill="#0D1B3E" />
                          <path d="M8 29C8 23.5 12.5 21 18 21C23.5 21 28 23.5 28 29" fill="#2563EB" />
                          <path d="M16 21L18 25L20 21" fill="#F8FAFC" />
                        </svg>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5 mr-1" />
                        {formData.avatarUrl ? "Change Photo" : "Upload Photo from Disk"}
                      </Button>
                      {formData.avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, avatarUrl: "" }))}
                          className="text-xs text-red-600 hover:underline px-2 py-1"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500">
                      PNG, JPG, or GIF up to 5MB. If you don&apos;t upload a custom photo, your avatar will automatically display your chosen gender icon below.
                    </p>
                  </div>
                </div>

                {/* Gender / Default Avatar Selector */}
                <div className="pt-2 border-t border-gray-200/70">
                  <span className="block text-[11px] font-semibold text-gray-600 mb-1.5">
                    Select Avatar Icon (if no photo uploaded):
                  </span>
                  <div className="grid grid-cols-2 gap-3 max-w-xs">
                    <button
                      type="button"
                      onClick={() => setFormData((p) => ({ ...p, gender: "male" }))}
                      className={cn(
                        "flex items-center gap-2 p-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer",
                        formData.gender === "male"
                          ? "border-blue-600 bg-blue-50/60 text-blue-900 shadow-2xs"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                      )}
                    >
                      <div className="h-5 w-5 rounded-full bg-[#1B3A6B] text-white flex items-center justify-center text-[10px]">
                        M
                      </div>
                      <span>Male Avatar</span>
                      {formData.gender === "male" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 ml-auto" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData((p) => ({ ...p, gender: "female" }))}
                      className={cn(
                        "flex items-center gap-2 p-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer",
                        formData.gender === "female"
                          ? "border-pink-600 bg-pink-50/60 text-pink-900 shadow-2xs"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                      )}
                    >
                      <div className="h-5 w-5 rounded-full bg-[#831843] text-white flex items-center justify-center text-[10px]">
                        F
                      </div>
                      <span>Female Avatar</span>
                      {formData.gender === "female" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-pink-600 ml-auto" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Company Name */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 2 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  What is your company or organization name?
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Freelancers will see this name on your project listings.
                </p>
              </div>

              <div>
                <label className="label label-required">Company / Brand Name</label>
                <input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => handleChange("companyName", e.target.value)}
                  placeholder="e.g. Acme Cloud Dynamics"
                  className="input"
                  autoFocus
                />
              </div>
            </div>
          )}

          {/* STEP 3: Company Website */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 3 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  What is your company website or primary domain?
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Used by our trust team to verify legitimacy and prevent spam proposals.
                </p>
              </div>

              <div>
                <label className="label">Company Website (Optional)</label>
                <input
                  type="url"
                  value={formData.companyWebsite}
                  onChange={(e) => handleChange("companyWebsite", e.target.value)}
                  placeholder="https://acmecloud.com"
                  className="input"
                  autoFocus
                />
              </div>
            </div>
          )}

          {/* STEP 4: Industry Sector */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 4 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  What industry best describes your business?
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Connects you with specialists experienced in your domain.
                </p>
              </div>

              <div>
                <label className="label label-required">Primary Industry</label>
                <select
                  value={formData.industry}
                  onChange={(e) => handleChange("industry", e.target.value)}
                  className="input cursor-pointer"
                >
                  {CLIENT_INDUSTRY_OPTIONS.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STEP 5: Company Size */}
          {step === 5 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 5 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  How large is your organization?
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Helps freelancers calibrate team workflows and delivery cadences.
                </p>
              </div>

              <div className="space-y-2">
                {CLIENT_COMPANY_SIZE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    onClick={() => handleChange("companySize", opt.value)}
                    className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-colors ${
                      formData.companySize === opt.value
                        ? "border-[#1B3A6B] bg-[#F0F4FA]"
                        : "border-[#E5E3DC] hover:border-[#1B3A6B]/50"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#1A1915]">
                      {opt.label}
                    </span>
                    <input
                      type="radio"
                      name="companySize"
                      checked={formData.companySize === opt.value}
                      onChange={() => handleChange("companySize", opt.value)}
                      className="text-[#1B3A6B]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6: Hiring Objectives */}
          {step === 6 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 6 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  What type of projects will you typically post?
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Briefly describe your near-term engineering or design requirements.
                </p>
              </div>

              <div>
                <label className="label">Hiring Scope & Objectives</label>
                <textarea
                  rows={4}
                  value={formData.hiringRequirements}
                  onChange={(e) => handleChange("hiringRequirements", e.target.value)}
                  placeholder="e.g. We are building a Next.js 15 enterprise platform and need senior full-stack developers and Figma UI/UX architects."
                  className="input min-h-[100px]"
                />
              </div>
            </div>
          )}

          {/* STEP 7: Country & Timezone */}
          {step === 7 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 7 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Location and Timezone
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Helps coordinate project communication and invoicing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label label-required">Country</label>
                  <select
                    value={formData.country}
                    onChange={(e) => handleChange("country", e.target.value)}
                    className="input cursor-pointer"
                  >
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Germany</option>
                    <option>India</option>
                    <option>Japan</option>
                    <option>Canada</option>
                    <option>Australia</option>
                    <option>Singapore</option>
                    <option>United Arab Emirates</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="label label-required mb-0">Primary Timezone</label>
                    {detectedLocation && (
                      <span className="text-[11px] text-[#7A7670] flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#1B3A6B]" />
                        {detectedLocation}
                      </span>
                    )}
                  </div>

                  <TimezoneSelect
                    value={formData.timezone}
                    onChange={(newTz, isManual) => {
                      handleChange("timezone", newTz);
                      if (isManual) markTzUserModified();
                    }}
                    detectedTimezone={detectedTimezone}
                    detectedLocation={detectedLocation}
                  />

                  {/* Detected Timezone Disclosure */}
                  {detectedTimezone && (
                    <div className="mt-2 rounded-lg bg-blue-50/70 border border-blue-200/60 p-2.5 text-xs text-[#1B3A6B] space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-medium">
                          <Clock className="h-3.5 w-3.5 text-[#1A7A4A]" />
                          <span>
                            Detected Timezone: <strong className="text-[#1A1915]">{detectedTimezone}</strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => reDetectTz()}
                          disabled={tzDetecting}
                          className="text-[11px] font-semibold text-[#1B3A6B] hover:underline cursor-pointer"
                        >
                          {tzDetecting ? "Detecting..." : "Re-detect"}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#7A7670]">
                        {hasExistingTzPreference
                          ? "Your previously selected preference is preserved. You can change it using the searchable dropdown above."
                          : `Preselected based on approximate location (${detectedLocation || "network detection"}). You can customize your timezone above.`}
                      </p>
                      {tzPermissionDenied && (
                        <div className="flex items-center gap-1 text-[11px] text-amber-800 pt-0.5">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span>Location access denied; approximate timezone estimated via network IP.</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 8: Mandatory Business Verification Document Upload */}
          {step === 8 && (
            <div className="space-y-5">
              <div>
                <Badge variant="blue" size="sm">Step 8 of 9 · Required</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Business Verification Document *
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Required: Attach your company incorporation certificate, GST/VAT tax document, or corporate identity proof so we can verify quality and fairness.
                </p>
              </div>

              {/* Drag and Drop / Click Area with Native File Access */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className={`p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors space-y-3 ${
                  formData.businessDocUploaded
                    ? "border-green-500 bg-green-50/30"
                    : "border-[#E5E3DC] bg-[#F8F7F4] hover:border-[#1B3A6B]"
                }`}
              >
                {formData.businessDocUploaded ? (
                  <div className="space-y-2">
                    <div className="mx-auto w-12 h-12 rounded-full bg-green-100 text-green-700 flex items-center justify-center">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-gray-900 block truncate max-w-sm mx-auto">
                        {formData.uploadedDocName}
                      </span>
                      <span className="text-[11px] text-green-700 font-semibold block">
                        ✓ File loaded ({formData.uploadedDocSize}) • Ready for submission
                      </span>
                    </div>
                    <div className="pt-2 flex justify-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                      >
                        Change File
                      </Button>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await removeOnboardingVerificationDoc("client");
                          setFormData((prev) => ({
                            ...prev,
                            businessDocUploaded: false,
                            uploadedDocName: "",
                            uploadedDocSize: "",
                          }));
                          toast.info("Document removed");
                        }}
                        className="text-xs text-red-600 hover:underline px-2 py-1"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-[#7A7670] mx-auto" />
                    <div>
                      <span className="text-xs font-semibold text-[#1A1915] block">
                        Click to browse local files or drag &amp; drop document here
                      </span>
                      <span className="text-[11px] text-[#7A7670]">
                        Supported formats: PDF, PNG, JPG, WebP (Max 15MB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      Choose File From Local Disk
                    </Button>
                  </>
                )}
              </div>

              {/* Approval Workflow Explanation Box */}
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-blue-900">
                  <ShieldCheck className="h-4 w-4 text-blue-700" />
                  <span>How Business Approval Works</span>
                </div>
                <ul className="space-y-1.5 text-[11px] text-blue-800 leading-relaxed list-disc list-inside">
                  <li>
                    <strong>Where it goes:</strong> Documents are securely reviewed by the WEYVORA Trust &amp; Quality team.
                  </li>
                  <li>
                    <strong>Quality &amp; Fairness:</strong> We review every profile before activation so clients and freelancers receive equal opportunity and high marketplace quality.
                  </li>
                  <li>
                    <strong>Notification:</strong> Once approved, your workspace unlocks automatically and we notify you via email.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* STEP 9: Review and Complete */}
          {step === 9 && (
            <div className="space-y-4">
              <div>
                <Badge variant="green" size="sm">Final Step 9 of 9</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Review &amp; Submit for Verification
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Confirm your company details. We will review your profile to uphold marketplace quality and inform you by email once activated.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] space-y-2.5 text-xs text-[#4A4740]">
                <div className="flex justify-between items-center">
                  <span className="text-[#7A7670]">Profile Avatar:</span>
                  <div className="flex items-center gap-2">
                    {formData.avatarUrl ? (
                      <img src={formData.avatarUrl} alt="Avatar" className="h-7 w-7 rounded-full object-cover border border-blue-500" />
                    ) : (
                      <span className="text-[11px] font-semibold text-blue-800 capitalize bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {formData.gender === "female" ? "Female Avatar Icon" : "Male Avatar Icon"}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7670]">Full Name:</span>
                  <span className="font-semibold text-[#1A1915]">{formData.fullName || "Not provided"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7670]">Company:</span>
                  <span className="font-semibold text-[#1A1915]">{formData.companyName || "Not provided"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7670]">Industry:</span>
                  <span className="font-semibold text-[#1A1915]">{formData.industry}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7670]">Company Size:</span>
                  <span className="font-semibold text-[#1A1915]">{formData.companySize}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7670]">Location:</span>
                  <span className="font-semibold text-[#1A1915]">{formData.country} ({formData.timezone})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7670]">Document Verification:</span>
                  <span className={formData.businessDocUploaded ? "text-green-700 font-semibold flex items-center gap-1" : "text-amber-700"}>
                    {formData.businessDocUploaded ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 inline" /> {formData.uploadedDocName || "Document Attached"}
                      </>
                    ) : (
                      "Document required before submission"
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-8 pt-6 border-t border-[#E5E3DC] flex items-center justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBack}
              disabled={step === 1 || saving}
              className={step === 1 ? "invisible" : ""}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous Step
            </Button>

            <Button
              id="wizard-next-step-btn"
              type="button"
              variant="primary"
              size="md"
              onClick={handleNext}
              loading={saving}
            >
              {step === totalSteps ? (
                <>Submit Profile for Review <CheckCircle2 className="h-4 w-4 ml-1.5" /></>
              ) : (
                <>Next Step <ChevronRight className="h-4 w-4 ml-1.5" /></>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
