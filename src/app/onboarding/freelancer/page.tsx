"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Award,
  Briefcase,
  GraduationCap,
  FolderGit2,
  DollarSign,
  Globe,
  ShieldCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Upload,
  Lock,
  Plus,
  Trash2,
  Loader2,
  Languages,
  Sparkles,
  ExternalLink,
  MapPin,
  Clock,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { TimezoneSelect } from "@/components/ui/TimezoneSelect";
import { useTimezoneDetector } from "@/lib/timezone/useTimezoneDetector";
import { getCurrencySymbol } from "@/lib/currency";
import {
  updateFreelancerProfile,
  completeOnboarding,
  getFreelancerOnboardingData,
  uploadOnboardingAvatar,
  uploadOnboardingVerificationDoc,
  removeOnboardingVerificationDoc,
} from "@/app/actions/profile";

export interface ExperienceItem {
  id?: string;
  company: string;
  role: string;
  period: string;
  description: string;
}

export interface EducationItem {
  id?: string;
  institution: string;
  degree: string;
  year: string;
}

export interface PortfolioItem {
  id?: string;
  title: string;
  url: string;
  description: string;
}

export default function FreelancerOnboardingWizard() {
  const router = useRouter();

  const [step, setStep] = React.useState(1);
  const totalSteps = 10;
  const [loadingInitial, setLoadingInitial] = React.useState(true);

  // Form State across all 10 steps — Clean initial state with ZERO demo data
  const [formData, setFormData] = React.useState({
    fullName: "",
    headline: "",
    bio: "",
    skills: [] as string[],
    experiences: [] as ExperienceItem[],
    education: [] as EducationItem[],
    portfolio: [] as PortfolioItem[],
    hourlyRate: "" as string | number,
    preferredCurrency: "USD",
    country: "",
    timezone: "",
    languages: [] as string[],
    identityDocUploaded: false,
    avatarUrl: "",
    uploadedIdDocName: "",
    uploadedIdDocSize: "",
  });

  // Local helper state for adding items
  const [newSkill, setNewSkill] = React.useState("");
  const [newLanguage, setNewLanguage] = React.useState("");

  // Modals / forms for repeatable items
  const [showExpForm, setShowExpForm] = React.useState(false);
  const [expDraft, setExpDraft] = React.useState<ExperienceItem>({
    company: "",
    role: "",
    period: "",
    description: "",
  });

  const [showEduForm, setShowEduForm] = React.useState(false);
  const [eduDraft, setEduDraft] = React.useState<EducationItem>({
    institution: "",
    degree: "",
    year: "",
  });

  const [showPortForm, setShowPortForm] = React.useState(false);
  const [portDraft, setPortDraft] = React.useState<PortfolioItem>({
    title: "",
    url: "",
    description: "",
  });

  const [saving, setSaving] = React.useState(false);
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null);
  const idDocInputRef = React.useRef<HTMLInputElement | null>(null);

  // Load existing authenticated user data on mount
  React.useEffect(() => {
    async function loadData() {
      try {
        const data = await getFreelancerOnboardingData();
        if (data) {
          setFormData({
            fullName: data.fullName || "",
            headline: data.headline || "",
            bio: data.bio || "",
            skills: data.skills || [],
            experiences: data.experiences || [],
            education: data.education || [],
            portfolio: data.portfolio || [],
            hourlyRate: data.hourlyRate !== "" && data.hourlyRate !== null ? data.hourlyRate : "",
            preferredCurrency: data.preferredCurrency || "USD",
            country: data.country || "",
            timezone: data.timezone || "",
            languages: data.languages || [],
            identityDocUploaded: Boolean(data.identityDocUploaded),
            avatarUrl: data.avatarUrl || "",
            uploadedIdDocName: data.uploadedIdDocName || "",
            uploadedIdDocSize: data.uploadedIdDocSize || "",
          });
          if (data.currentStep && data.currentStep > 1 && data.currentStep <= totalSteps) {
            setStep(data.currentStep);
          }
        }
      } catch (err) {
        console.error("Failed to load onboarding data:", err);
      } finally {
        setLoadingInitial(false);
      }
    }
    loadData();
  }, []);

  // Compute dynamic genuine progress based on completed steps
  const progressPercent = Math.round((step / totalSteps) * 100);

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
        if (prev.timezone) return prev; // Do not overwrite if user already selected a timezone
        return { ...prev, timezone: detectedTz };
      });
    },
  });

  function handleChange(field: string, value: unknown) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  async function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Avatar image must be under 5MB");
      return;
    }

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadOnboardingAvatar(fd, "freelancer");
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
      reader.onload = (event) => {
        if (event.target?.result) {
          setFormData((prev) => ({
            ...prev,
            avatarUrl: event.target?.result as string,
          }));
          toast.success("Profile photo uploaded from disk!");
        }
      };
      reader.readAsDataURL(file);
    } else {
      toast.error("Could not upload photo. Please try a smaller image (under 150KB).");
    }
  }

  async function handleIdDocSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error("File size exceeds 15MB limit.");
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadOnboardingVerificationDoc(fd, "freelancer");
      if (res?.error || !res?.doc) {
        toast.error(res?.error || "Failed to upload identity document.");
        return;
      }
      setFormData((prev) => ({
        ...prev,
        identityDocUploaded: true,
        uploadedIdDocName: res.doc.fileName,
        uploadedIdDocSize: res.doc.fileSize,
      }));
      toast.success(`ID Document uploaded securely: ${res.doc.fileName} (${res.doc.fileSize})`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload identity document.");
    } finally {
      setSaving(false);
    }
  }



  // --- Skills Management ---
  function addSkill(skillName?: string) {
    const target = (skillName || newSkill).trim();
    if (!target) return;
    if (formData.skills.some((s) => s.toLowerCase() === target.toLowerCase())) {
      toast.error("Skill already added");
      return;
    }
    setFormData((prev) => ({ ...prev, skills: [...prev.skills, target] }));
    setNewSkill("");
  }

  function removeSkill(skillToRemove: string) {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  }

  // --- Languages Management ---
  function addLanguage(langName?: string) {
    const target = (langName || newLanguage).trim();
    if (!target) return;
    if (formData.languages.some((l) => l.toLowerCase() === target.toLowerCase())) {
      toast.error("Language already added");
      return;
    }
    setFormData((prev) => ({ ...prev, languages: [...prev.languages, target] }));
    setNewLanguage("");
  }

  function removeLanguage(langToRemove: string) {
    setFormData((prev) => ({
      ...prev,
      languages: prev.languages.filter((l) => l !== langToRemove),
    }));
  }

  // --- Experience Management ---
  function saveExperience() {
    if (!expDraft.company.trim() || !expDraft.role.trim()) {
      toast.error("Company name and job title are required");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      experiences: [...prev.experiences, { ...expDraft, id: `exp-${Date.now()}` }],
    }));
    setExpDraft({ company: "", role: "", period: "", description: "" });
    setShowExpForm(false);
    toast.success("Position added");
  }

  function removeExperience(index: number) {
    setFormData((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((_, i) => i !== index),
    }));
  }

  // --- Education Management ---
  function saveEducation() {
    if (!eduDraft.institution.trim() || !eduDraft.degree.trim()) {
      toast.error("Institution name and degree/credential are required");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      education: [...prev.education, { ...eduDraft, id: `edu-${Date.now()}` }],
    }));
    setEduDraft({ institution: "", degree: "", year: "" });
    setShowEduForm(false);
    toast.success("Education entry added");
  }

  function removeEducation(index: number) {
    setFormData((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  }

  // --- Portfolio Management ---
  function savePortfolio() {
    if (!portDraft.title.trim() || !portDraft.url.trim()) {
      toast.error("Project title and URL are required");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      portfolio: [...prev.portfolio, { ...portDraft, id: `port-${Date.now()}` }],
    }));
    setPortDraft({ title: "", url: "", description: "" });
    setShowPortForm(false);
    toast.success("Portfolio item added");
  }

  function removePortfolio(index: number) {
    setFormData((prev) => ({
      ...prev,
      portfolio: prev.portfolio.filter((_, i) => i !== index),
    }));
  }

  async function handleNext() {
    // Validations per step
    if (step === 1 && !formData.fullName.trim()) {
      toast.error("Please enter your legal name");
      return;
    }
    if (step === 2 && !formData.headline.trim()) {
      toast.error("Please provide a professional headline");
      return;
    }
    if (step === 3 && formData.skills.length === 0) {
      toast.error("Please add at least one core skill");
      return;
    }
    if (step === 7) {
      const rateNum = Number(formData.hourlyRate);
      if (!formData.hourlyRate || isNaN(rateNum) || rateNum < 5) {
        toast.error("Please enter a valid hourly rate (minimum $5/hr)");
        return;
      }
    }
    if (step === 8) {
      if (!formData.country) {
        toast.error("Please select your country of residence");
        return;
      }
      if (!formData.timezone) {
        toast.error("Please select your preferred timezone");
        return;
      }
      if (formData.languages.length === 0) {
        toast.error("Please add at least one language you communicate in");
        return;
      }
    }
    if ((step === 9 || step === totalSteps) && !formData.identityDocUploaded) {
      toast.error("Identity verification document is required. Please upload your government-issued ID to continue.");
      return;
    }

    setSaving(true);
    try {
      const savePayload: Record<string, unknown> = {
        full_name: formData.fullName.trim(),
        professional_headline: formData.headline.trim(),
        bio: formData.bio.trim(),
        skills: formData.skills,
        experiences: formData.experiences,
        education: formData.education,
        portfolio: formData.portfolio,
        hourly_rate: formData.hourlyRate ? Number(formData.hourlyRate) : null,
        preferred_currency: formData.preferredCurrency,
        country: formData.country,
        timezone: formData.timezone,
        languages: formData.languages,
        identityDocUploaded: formData.identityDocUploaded,
      };
      if (
        formData.avatarUrl &&
        (!formData.avatarUrl.startsWith("data:") || formData.avatarUrl.length < 200_000)
      ) {
        savePayload.avatar_url = formData.avatarUrl;
      }

      const saveRes = await updateFreelancerProfile(
        step < totalSteps ? step + 1 : totalSteps,
        savePayload
      );
      if (saveRes?.error) {
        toast.error(saveRes.error);
        return;
      }
    } catch (e: any) {
      console.error("Save step error:", e);
      toast.error(e?.message || "Failed to save onboarding progress. Please try again.");
      return;
    } finally {
      setSaving(false);
    }

    if (step < totalSteps) {
      setStep((prev) => prev + 1);
    } else {
      setSaving(true);
      try {
        const res = await completeOnboarding("freelancer");
        if (res?.error) {
          toast.error(res.error);
        } else {
          toast.success("Profile submitted! We are reviewing your details and will notify you soon.");
          window.location.href = "/pending-review";
        }
      } catch (e: any) {
        toast.error(e?.message || "Failed to submit profile for review.");
      } finally {
        setSaving(false);
      }
    }
  }

  function handleBack() {
    if (step > 1) {
      setStep((prev) => prev - 1);
    }
  }

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#1B3A6B] mx-auto" />
          <p className="text-sm font-semibold text-gray-700">Loading your profile workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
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
                Freelancer Profile Setup
              </span>
              <span className="text-[11px] text-gray-500">
                Step {step} of {totalSteps}: Complete mandatory profile steps
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full">
              {progressPercent}% Complete
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-green-600 h-full transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Wizard Card Container */}
        <div className="p-8 bg-white border border-gray-200 rounded-xl shadow-xs">
          {/* STEP 1: Name & Avatar */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 1 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Legal Name & Profile Identity
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Your legal name will be displayed on certified assessment badges, proposals, and contracts.
                </p>
              </div>

              <div>
                <label className="label label-required">Full Legal Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="input"
                  autoFocus
                />
              </div>

              <div className="pt-2">
                <input
                  type="file"
                  ref={avatarInputRef}
                  onChange={handleAvatarSelect}
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                />
                <label className="label">Profile Photo (Optional)</label>
                <div className="flex items-center gap-4">
                  {formData.avatarUrl ? (
                    <img
                      src={formData.avatarUrl}
                      alt="Avatar Preview"
                      className="h-16 w-16 rounded-full object-cover border-2 border-blue-600 shadow-xs"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-[#EEF2F8] border border-[#C5D2E8] flex items-center justify-center text-[#1B3A6B] font-bold text-xl">
                      {formData.fullName ? formData.fullName[0].toUpperCase() : "U"}
                    </div>
                  )}
                  <div className="space-y-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {formData.avatarUrl ? "Change Photo" : "Upload From Disk"}
                    </Button>
                    <span className="text-[11px] text-gray-500 block">
                      PNG, JPG up to 5MB
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Professional Headline */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 2 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Professional Headline & Summary
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Summarize your specialized engineering, design, or professional expertise in one punchy line.
                </p>
              </div>

              <div>
                <label className="label label-required">Professional Headline</label>
                <input
                  type="text"
                  value={formData.headline}
                  onChange={(e) => handleChange("headline", e.target.value)}
                  placeholder="e.g. Senior Full Stack Engineer & Cloud Architect"
                  className="input"
                  autoFocus
                />
              </div>

              <div>
                <label className="label">Bio / Professional Summary</label>
                <textarea
                  rows={4}
                  value={formData.bio}
                  onChange={(e) => handleChange("bio", e.target.value)}
                  placeholder="Briefly describe your background, core tools, key architectures, and measurable deliverables..."
                  className="input min-h-[100px]"
                />
              </div>
            </div>
          )}

          {/* STEP 3: Skills & Specializations */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <Badge variant="blue" size="sm">Step 3 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Core Skills & Technical Specializations
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Add the technologies, languages, and frameworks you specialize in.
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                  placeholder="Type a skill (e.g. Next.js, Python, Figma, Docker)..."
                  className="input"
                />
                <Button type="button" variant="secondary" size="md" onClick={() => addSkill()}>
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>

              {/* Quick suggestion pills */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  Suggested Popular Skills (Click to add):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Next.js",
                    "React",
                    "TypeScript",
                    "Node.js",
                    "Python",
                    "Tailwind CSS",
                    "PostgreSQL",
                    "Figma",
                    "Docker",
                    "GraphQL",
                  ].map((sug) => {
                    const already = formData.skills.includes(sug);
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => !already && addSkill(sug)}
                        disabled={already}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                          already
                            ? "bg-gray-100 text-gray-400 border-gray-200 cursor-default"
                            : "bg-white text-gray-700 border-gray-200 hover:border-blue-500 hover:text-blue-700 hover:bg-blue-50/50 cursor-pointer"
                        }`}
                      >
                        + {sug}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Skills List */}
              <div className="pt-2">
                <label className="label">
                  Selected Skills ({formData.skills.length})
                </label>
                {formData.skills.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-gray-300 text-center text-xs text-gray-500 bg-gray-50/50">
                    No skills added yet. Add at least one skill to showcase your core competencies.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {formData.skills.map((s) => (
                      <span
                        key={s}
                        className="skill-tag text-xs py-1 px-3 bg-[#EEF2F8] text-[#1B3A6B] border-[#C5D2E8] flex items-center gap-1.5 rounded-lg"
                      >
                        {s}
                        <button
                          type="button"
                          onClick={() => removeSkill(s)}
                          className="hover:text-red-700 font-bold ml-1 cursor-pointer"
                          aria-label={`Remove ${s}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Work Experience */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 4 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Work Experience
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Add relevant employment, consulting engagements, or past roles (optional).
                </p>
              </div>

              {/* Existing List */}
              {formData.experiences.length === 0 && !showExpForm ? (
                <div className="p-6 rounded-xl border border-dashed border-gray-300 text-center space-y-2 bg-gray-50/50">
                  <Briefcase className="h-8 w-8 text-gray-400 mx-auto" />
                  <p className="text-xs font-semibold text-gray-700">No work experience added yet</p>
                  <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                    Adding past roles helps hiring clients evaluate your experience. You can add positions now or proceed to the next step.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.experiences.map((exp, idx) => (
                    <div
                      key={exp.id || idx}
                      className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] text-xs space-y-1 relative"
                    >
                      <button
                        type="button"
                        onClick={() => removeExperience(idx)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-600 transition-colors"
                        title="Delete position"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="flex justify-between font-bold text-[#1A1915] pr-8">
                        <span>{exp.role}</span>
                        <span className="text-[#7A7670] font-normal">{exp.period}</span>
                      </div>
                      <p className="text-[#1B3A6B] font-medium">{exp.company}</p>
                      {exp.description && <p className="text-[#4A4740] pt-1">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              )}

              {/* Form to add position */}
              {showExpForm ? (
                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/20 space-y-3 text-xs">
                  <h4 className="font-bold text-gray-900">Add Work Position</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="label label-required">Company Name</label>
                      <input
                        type="text"
                        value={expDraft.company}
                        onChange={(e) => setExpDraft({ ...expDraft, company: e.target.value })}
                        placeholder="e.g. Acme Corporation"
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="label label-required">Job Title / Role</label>
                      <input
                        type="text"
                        value={expDraft.role}
                        onChange={(e) => setExpDraft({ ...expDraft, role: e.target.value })}
                        placeholder="e.g. Full Stack Developer"
                        className="input"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Period / Duration</label>
                    <input
                      type="text"
                      value={expDraft.period}
                      onChange={(e) => setExpDraft({ ...expDraft, period: e.target.value })}
                      placeholder="e.g. 2022 - Present or Jan 2021 - Dec 2023"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Key Deliverables / Description (Optional)</label>
                    <textarea
                      rows={2}
                      value={expDraft.description}
                      onChange={(e) => setExpDraft({ ...expDraft, description: e.target.value })}
                      placeholder="Summary of responsibilities and achievements..."
                      className="input"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowExpForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="button" variant="primary" size="sm" onClick={saveExperience}>
                      Save Position
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowExpForm(true)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Position
                </Button>
              )}
            </div>
          )}

          {/* STEP 5: Education */}
          {step === 5 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 5 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Education & Qualifications
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Add university degrees, engineering certifications, or vocational education (optional).
                </p>
              </div>

              {formData.education.length === 0 && !showEduForm ? (
                <div className="p-6 rounded-xl border border-dashed border-gray-300 text-center space-y-2 bg-gray-50/50">
                  <GraduationCap className="h-8 w-8 text-gray-400 mx-auto" />
                  <p className="text-xs font-semibold text-gray-700">No education entries added yet</p>
                  <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                    Highlight your academic credentials or certificates. You can add entries or skip forward.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.education.map((edu, idx) => (
                    <div
                      key={edu.id || idx}
                      className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] text-xs space-y-1 relative"
                    >
                      <button
                        type="button"
                        onClick={() => removeEducation(idx)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-600 transition-colors"
                        title="Delete qualification"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="flex justify-between font-bold text-[#1A1915] pr-8">
                        <span>{edu.degree}</span>
                        {edu.year && <span className="text-[#7A7670] font-normal">{edu.year}</span>}
                      </div>
                      <p className="text-[#4A4740]">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              )}

              {showEduForm ? (
                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/20 space-y-3 text-xs">
                  <h4 className="font-bold text-gray-900">Add Academic Qualification</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="label label-required">Institution / University</label>
                      <input
                        type="text"
                        value={eduDraft.institution}
                        onChange={(e) => setEduDraft({ ...eduDraft, institution: e.target.value })}
                        placeholder="e.g. University of California"
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="label label-required">Degree / Certificate</label>
                      <input
                        type="text"
                        value={eduDraft.degree}
                        onChange={(e) => setEduDraft({ ...eduDraft, degree: e.target.value })}
                        placeholder="e.g. B.S. in Computer Science"
                        className="input"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Year of Completion</label>
                    <input
                      type="text"
                      value={eduDraft.year}
                      onChange={(e) => setEduDraft({ ...eduDraft, year: e.target.value })}
                      placeholder="e.g. 2022"
                      className="input"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowEduForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="button" variant="primary" size="sm" onClick={saveEducation}>
                      Save Qualification
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowEduForm(true)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Qualification
                </Button>
              )}
            </div>
          )}

          {/* STEP 6: Portfolio */}
          {step === 6 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 6 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Portfolio Items
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Attach case studies, GitHub repositories, or live project URLs (optional).
                </p>
              </div>

              {formData.portfolio.length === 0 && !showPortForm ? (
                <div className="p-6 rounded-xl border border-dashed border-gray-300 text-center space-y-2 bg-gray-50/50">
                  <FolderGit2 className="h-8 w-8 text-gray-400 mx-auto" />
                  <p className="text-xs font-semibold text-gray-700">No portfolio projects added yet</p>
                  <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                    Showcasing previous work significantly increases proposal acceptance rates.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.portfolio.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] text-xs space-y-1 relative"
                    >
                      <button
                        type="button"
                        onClick={() => removePortfolio(idx)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-600 transition-colors"
                        title="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="font-bold text-[#1A1915] pr-8">{item.title}</div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#1B3A6B] underline flex items-center gap-1 hover:text-blue-800"
                      >
                        {item.url} <ExternalLink className="h-3 w-3 inline" />
                      </a>
                      {item.description && <p className="text-[#4A4740] pt-1">{item.description}</p>}
                    </div>
                  ))}
                </div>
              )}

              {showPortForm ? (
                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/20 space-y-3 text-xs">
                  <h4 className="font-bold text-gray-900">Add Portfolio Project</h4>
                  <div>
                    <label className="label label-required">Project Title</label>
                    <input
                      type="text"
                      value={portDraft.title}
                      onChange={(e) => setPortDraft({ ...portDraft, title: e.target.value })}
                      placeholder="e.g. Distributed Task Orchestrator"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label label-required">Project or Repository URL</label>
                    <input
                      type="url"
                      value={portDraft.url}
                      onChange={(e) => setPortDraft({ ...portDraft, url: e.target.value })}
                      placeholder="e.g. https://github.com/username/project"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Project Overview (Optional)</label>
                    <textarea
                      rows={2}
                      value={portDraft.description}
                      onChange={(e) => setPortDraft({ ...portDraft, description: e.target.value })}
                      placeholder="Key features, architecture, and impact..."
                      className="input"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowPortForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="button" variant="primary" size="sm" onClick={savePortfolio}>
                      Save Project
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowPortForm(true)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Portfolio Project
                </Button>
              )}
            </div>
          )}

          {/* STEP 7: Hourly Rate & Currency */}
          {step === 7 && (
            <div className="space-y-4">
              <div>
                <Badge variant="blue" size="sm">Step 7 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Target Hourly Rate & Currency
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Specify your target billing rate. WEYVORA applies a transparent 5% platform fee on completed contracts.
                </p>
              </div>

              {/* Quick rate suggestions */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  Suggested Rates (Optional quick pick):
                </span>
                <div className="flex flex-wrap gap-2">
                  {[25, 45, 65, 85, 120].map((rateOption) => (
                    <button
                      key={rateOption}
                      type="button"
                      onClick={() => handleChange("hourlyRate", rateOption)}
                      className={`px-3 py-1 text-xs rounded-lg font-semibold border transition-all cursor-pointer ${
                        Number(formData.hourlyRate) === rateOption
                          ? "bg-[#1B3A6B] text-white border-[#1B3A6B]"
                          : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      {getCurrencySymbol(formData.preferredCurrency)}{rateOption}/hr
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="label label-required">Target Hourly Rate</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-semibold text-[#7A7670]">
                      {getCurrencySymbol(formData.preferredCurrency)}
                    </span>
                    <input
                      type="number"
                      min={5}
                      max={1000}
                      value={formData.hourlyRate}
                      onChange={(e) => handleChange("hourlyRate", e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="e.g. 50"
                      className="input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="label label-required">Billing Currency</label>
                  <select
                    value={formData.preferredCurrency}
                    onChange={(e) => handleChange("preferredCurrency", e.target.value)}
                    className="input cursor-pointer"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="AUD">AUD (A$)</option>
                    <option value="CAD">CAD (C$)</option>
                    <option value="JPY">JPY (¥)</option>
                  </select>
                </div>
              </div>

              {/* Commission Breakdown computation */}
              {Number(formData.hourlyRate) > 0 ? (
                <div className="p-4 rounded-xl bg-[#F0F9F4] border border-[#A7D9BC] text-xs text-[#1A7A4A] space-y-1">
                  <p className="font-bold">Transparent 5% Take-Home Computation:</p>
                  <p>
                    At {formData.preferredCurrency} {Number(formData.hourlyRate)}/hr, you take home{" "}
                    <strong>{formData.preferredCurrency} {(Number(formData.hourlyRate) * 0.95).toFixed(2)}/hr</strong>.
                    Platform fee is only {formData.preferredCurrency} {(Number(formData.hourlyRate) * 0.05).toFixed(2)}/hr.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-500">
                  Enter your target hourly rate above to view your net take-home calculation.
                </div>
              )}
            </div>
          )}

          {/* STEP 8: Country, Timezone, Languages */}
          {step === 8 && (
            <div className="space-y-5">
              <div>
                <Badge variant="blue" size="sm">Step 8 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Country, Timezone & Preferred Languages
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Specify your location and the languages you communicate in for client contracts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label label-required" htmlFor="country">Country of Residence</label>
                  <select
                    id="country"
                    name="country"
                    value={formData.country}
                    onChange={(e) => handleChange("country", e.target.value)}
                    className="input cursor-pointer"
                  >
                    <option value="" disabled>-- Select Country --</option>
                    <option value="India">India</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Germany">Germany</option>
                    <option value="Canada">Canada</option>
                    <option value="Australia">Australia</option>
                    <option value="Japan">Japan</option>
                    <option value="Singapore">Singapore</option>
                    <option value="Netherlands">Netherlands</option>
                    <option value="France">France</option>
                    <option value="Brazil">Brazil</option>
                    <option value="Global">Other / Global</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="label label-required mb-0">Preferred Timezone</label>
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

              {/* Dedicated Preferred Languages Section */}
              <div className="space-y-3 pt-1 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <Languages className="h-4 w-4 text-[#1B3A6B]" />
                  <label className="label label-required mb-0">Preferred Working Languages</label>
                </div>

                {/* Quick pick chips */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "English (Fluent)",
                    "English (Native)",
                    "Spanish (Conversational)",
                    "Hindi (Native)",
                    "German (Conversational)",
                    "French (Basic)",
                    "Japanese (Basic)",
                  ].map((langOption) => {
                    const already = formData.languages.includes(langOption);
                    return (
                      <button
                        key={langOption}
                        type="button"
                        onClick={() => !already && addLanguage(langOption)}
                        disabled={already}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                          already
                            ? "bg-gray-100 text-gray-400 border-gray-200 cursor-default"
                            : "bg-white text-gray-700 border-gray-200 hover:border-blue-500 hover:text-blue-700 hover:bg-blue-50/50 cursor-pointer"
                        }`}
                      >
                        + {langOption}
                      </button>
                    );
                  })}
                </div>

                {/* Custom language input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLanguage())}
                    placeholder="Or type a language (e.g. Italian, Mandarin)..."
                    className="input"
                  />
                  <Button type="button" variant="secondary" size="md" onClick={() => addLanguage()}>
                    <Plus className="h-4 w-4 mr-1" /> Add
                  </Button>
                </div>

                {/* Selected Languages */}
                <div>
                  {formData.languages.length === 0 ? (
                    <p className="text-[11px] text-gray-500 italic">
                      No languages added yet. Please add at least one language.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {formData.languages.map((l) => (
                        <span
                          key={l}
                          className="text-xs py-1 px-3 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg flex items-center gap-1.5 font-medium"
                        >
                          {l}
                          <button
                            type="button"
                            onClick={() => removeLanguage(l)}
                            className="hover:text-red-700 font-bold ml-1 cursor-pointer"
                            aria-label={`Remove ${l}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: Identity Verification */}
          {step === 9 && (
            <div className="space-y-4">
              <input
                type="file"
                ref={idDocInputRef}
                onChange={handleIdDocSelect}
                accept=".pdf,.png,.jpg,.jpeg"
                className="hidden"
              />
              <div>
                <Badge variant="blue" size="sm">Step 9 of 10 · Required</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Identity Verification *
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Required: Attach your government-issued ID (Passport, National ID, or Driver&apos;s License) so we can verify quality and fairness for everyone on WEYVORA.
                </p>
              </div>

              <div
                onClick={() => idDocInputRef.current?.click()}
                className={`p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors space-y-3 ${
                  formData.identityDocUploaded
                    ? "border-green-500 bg-green-50/40"
                    : "border-[#E5E3DC] bg-[#F8F7F4] hover:border-[#1B3A6B]"
                }`}
              >
                <ShieldCheck className="h-8 w-8 text-[#1B3A6B] mx-auto" />
                {formData.identityDocUploaded ? (
                  <div>
                    <span className="text-xs font-bold text-gray-900 block truncate max-w-sm mx-auto">
                      {formData.uploadedIdDocName || "Official ID Document"}
                    </span>
                    <span className="text-[11px] text-green-700 font-semibold block mt-0.5">
                      ✓ Uploaded securely ({formData.uploadedIdDocSize || "Stored"}) • Ready for verification review
                    </span>
                    <div className="pt-2 flex justify-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          idDocInputRef.current?.click();
                        }}
                      >
                        Change File
                      </Button>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await removeOnboardingVerificationDoc("freelancer");
                          setFormData((prev) => ({
                            ...prev,
                            identityDocUploaded: false,
                            uploadedIdDocName: "",
                            uploadedIdDocSize: "",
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
                    <div>
                      <span className="text-xs font-semibold text-[#1A1915] block">
                        Click to select identity document from your computer
                      </span>
                      <span className="text-[11px] text-[#7A7670]">
                        Supported formats: PDF, PNG, JPG (Max 15MB) • Encrypted at rest
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        idDocInputRef.current?.click();
                      }}
                    >
                      Choose Document From Disk
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* STEP 10: Review and Publish */}
          {step === 10 && (
            <div className="space-y-5">
              <div>
                <Badge variant="green" size="sm">Step 10 of 10</Badge>
                <h2 className="text-xl font-bold text-[#1A1915] mt-2">
                  Review & Publish Your Professional Profile
                </h2>
                <p className="text-xs text-[#7A7670] mt-1">
                  Verify your profile details below. Publishing unlocks the verified freelance marketplace, proctored assessments, and proposal submission engine.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] space-y-3.5 text-xs text-[#4A4740]">
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Full Name:</span>
                  <span className="font-bold text-[#1A1915] text-sm">{formData.fullName || "—"}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Professional Headline:</span>
                  <span className="font-semibold text-[#1A1915] text-right">{formData.headline || "—"}</span>
                </div>
                <div className="pb-2 border-b border-gray-200 space-y-1">
                  <span className="text-[#7A7670] block">Technical Skills ({formData.skills.length}):</span>
                  {formData.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {formData.skills.map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded bg-blue-100 text-[#1B3A6B] text-[11px] font-semibold">
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-400 italic">None specified</span>
                  )}
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Work Experience:</span>
                  <span className="font-medium text-[#1A1915]">
                    {formData.experiences.length > 0
                      ? `${formData.experiences.length} position(s) added`
                      : "None added"}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Education / Qualifications:</span>
                  <span className="font-medium text-[#1A1915]">
                    {formData.education.length > 0
                      ? `${formData.education.length} entry(s) added`
                      : "None added"}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Portfolio Projects:</span>
                  <span className="font-medium text-[#1A1915]">
                    {formData.portfolio.length > 0
                      ? `${formData.portfolio.length} project(s) added`
                      : "None added"}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Target Hourly Rate:</span>
                  <span className="font-bold text-[#1A7A4A]">
                    {formData.hourlyRate
                      ? `${formData.preferredCurrency} ${formData.hourlyRate}/hr`
                      : "Not set"}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Location & Timezone:</span>
                  <span className="font-medium text-[#1A1915]">
                    {formData.country ? `${formData.country} • ${formData.timezone}` : "Not specified"}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[#7A7670]">Languages:</span>
                  <span className="font-medium text-[#1A1915]">
                    {formData.languages.length > 0 ? formData.languages.join(", ") : "None specified"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#7A7670]">Identity Verification:</span>
                  <span className="font-semibold text-[#1B3A6B]">
                    {formData.identityDocUploaded ? "✓ Document attached for review" : "Self-attested (Unverified)"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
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
