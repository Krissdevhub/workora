"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Briefcase,
  GraduationCap,
  FolderGit2,
  DollarSign,
  Globe,
  Languages,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Loader2,
  Upload,
  AlertCircle,
  Clock,
  Sparkles,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { TimezoneSelect } from "@/components/ui/TimezoneSelect";
import { useTimezoneDetector } from "@/lib/timezone/useTimezoneDetector";
import { saveFreelancerFullProfile } from "@/app/actions/profile";

interface ExperienceItem {
  id?: string;
  company: string;
  role: string;
  period?: string;
  description?: string;
}

interface EducationItem {
  id?: string;
  institution: string;
  degree: string;
  year?: string;
}

interface PortfolioItem {
  id?: string;
  title: string;
  url: string;
  description?: string;
}

interface FreelancerProfileEditFormProps {
  initialData: {
    id: string;
    fullName: string;
    avatarUrl: string;
    professionalHeadline: string;
    bio: string;
    hourlyRate: number | null;
    preferredCurrency: string;
    country: string;
    timezone: string;
    languages: string[];
    skills: string[];
    experiences: ExperienceItem[];
    education: EducationItem[];
    portfolio: PortfolioItem[];
    profileCompletion: number;
    identityVerificationStatus: string;
  };
}

export function FreelancerProfileEditForm({ initialData }: FreelancerProfileEditFormProps) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  // Form State initialized directly from database record
  const [fullName, setFullName] = React.useState(initialData.fullName || "");
  const [avatarUrl, setAvatarUrl] = React.useState(initialData.avatarUrl || "");
  const [professionalHeadline, setProfessionalHeadline] = React.useState(initialData.professionalHeadline || "");
  const [bio, setBio] = React.useState(initialData.bio || "");
  const [hourlyRate, setHourlyRate] = React.useState(
    initialData.hourlyRate !== null && initialData.hourlyRate !== undefined
      ? String(initialData.hourlyRate)
      : ""
  );
  const [preferredCurrency, setPreferredCurrency] = React.useState(initialData.preferredCurrency || "USD");
  const [country, setCountry] = React.useState(initialData.country || "India");
  const [timezone, setTimezone] = React.useState(initialData.timezone || "Asia/Kolkata");
  const [languages, setLanguages] = React.useState<string[]>(initialData.languages || ["English"]);
  const [skills, setSkills] = React.useState<string[]>(initialData.skills || []);
  const [experiences, setExperiences] = React.useState<ExperienceItem[]>(initialData.experiences || []);
  const [education, setEducation] = React.useState<EducationItem[]>(initialData.education || []);
  const [portfolio, setPortfolio] = React.useState<PortfolioItem[]>(initialData.portfolio || []);

  // Inline input helpers
  const [newSkill, setNewSkill] = React.useState("");
  const [newLang, setNewLang] = React.useState("");
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null);

  // Experience modal/drawer draft
  const [expDraft, setExpDraft] = React.useState<ExperienceItem>({ company: "", role: "", period: "Present", description: "" });
  const [showExpForm, setShowExpForm] = React.useState(false);

  // Education draft
  const [eduDraft, setEduDraft] = React.useState<EducationItem>({ institution: "", degree: "", year: "" });
  const [showEduForm, setShowEduForm] = React.useState(false);

  // Portfolio draft
  const [portDraft, setPortDraft] = React.useState<PortfolioItem>({ title: "", url: "", description: "" });
  const [showPortForm, setShowPortForm] = React.useState(false);

  // Timezone Detector (preserving explicit selection)
  const {
    detecting: tzDetecting,
    detectedTimezone,
    detectedLocation,
    permissionDenied: tzPermissionDenied,
    hasExistingPreference: hasExistingTzPreference,
    markUserModified: markTzUserModified,
    reDetect: reDetectTz,
  } = useTimezoneDetector({
    initialTimezone: initialData.timezone,
    onDetect: (detectedTz) => {
      // If user had no stored timezone, prefill with detected
      if (!timezone) {
        setTimezone(detectedTz);
      }
    },
  });

  // Photo upload handler
  function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Avatar image must be under 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const dataUrl = uploadEvent.target?.result as string;
      setAvatarUrl(dataUrl);
      toast.success("Profile photo updated. Save to apply.");
    };
    reader.readAsDataURL(file);
  }

  // Skills handlers
  function handleAddSkill() {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      toast.error("Skill already added");
      return;
    }
    setSkills([...skills, trimmed]);
    setNewSkill("");
  }

  function handleRemoveSkill(skillToRemove: string) {
    setSkills(skills.filter((s) => s !== skillToRemove));
  }

  // Language handlers
  function handleAddLanguage() {
    const trimmed = newLang.trim();
    if (!trimmed) return;
    if (languages.some((l) => l.toLowerCase() === trimmed.toLowerCase())) {
      toast.error("Language already added");
      return;
    }
    setLanguages([...languages, trimmed]);
    setNewLang("");
  }

  function handleRemoveLanguage(langToRemove: string) {
    setLanguages(languages.filter((l) => l !== langToRemove));
  }

  // Work Experience Handlers
  function handleAddExperience() {
    if (!expDraft.company.trim() || !expDraft.role.trim()) {
      toast.error("Company name and job title are required");
      return;
    }
    setExperiences([...experiences, { ...expDraft }]);
    setExpDraft({ company: "", role: "", period: "Present", description: "" });
    setShowExpForm(false);
  }

  function handleRemoveExperience(index: number) {
    setExperiences(experiences.filter((_, i) => i !== index));
  }

  // Education Handlers
  function handleAddEducation() {
    if (!eduDraft.institution.trim() || !eduDraft.degree.trim()) {
      toast.error("Institution name and degree are required");
      return;
    }
    setEducation([...education, { ...eduDraft }]);
    setEduDraft({ institution: "", degree: "", year: "" });
    setShowEduForm(false);
  }

  function handleRemoveEducation(index: number) {
    setEducation(education.filter((_, i) => i !== index));
  }

  // Portfolio Handlers
  function handleAddPortfolio() {
    if (!portDraft.title.trim() || !portDraft.url.trim()) {
      toast.error("Project title and valid URL are required");
      return;
    }
    setPortfolio([...portfolio, { ...portDraft }]);
    setPortDraft({ title: "", url: "", description: "" });
    setShowPortForm(false);
  }

  function handleRemovePortfolio(index: number) {
    setPortfolio(portfolio.filter((_, i) => i !== index));
  }

  // Save full profile
  async function handleSave(e?: React.FormEvent) {
    if (e) e.preventDefault();

    if (!fullName.trim()) {
      toast.error("Full Name is required");
      return;
    }
    if (!professionalHeadline.trim()) {
      toast.error("Professional headline is required");
      return;
    }
    if (!country.trim()) {
      toast.error("Country of residence is required");
      return;
    }
    if (!timezone.trim()) {
      toast.error("Timezone is required");
      return;
    }

    setSaving(true);
    try {
      const rateNum = hourlyRate.trim() ? Number(hourlyRate) : null;

      const result = await saveFreelancerFullProfile({
        fullName: fullName.trim(),
        avatarUrl: avatarUrl || undefined,
        professionalHeadline: professionalHeadline.trim(),
        bio: bio.trim(),
        hourlyRate: rateNum,
        preferredCurrency,
        country: country.trim(),
        timezone: timezone.trim(),
        languages,
        skills,
        experiences,
        education,
        portfolio,
      });

      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Freelancer profile updated and published successfully!");
        router.push("/dashboard/freelancer/profile");
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Top Header / Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E3DC]">
        <div>
          <Link
            href="/dashboard/freelancer/profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B3A6B] hover:underline mb-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Profile
          </Link>
          <h1 className="text-2xl font-extrabold text-[#1A1915]">Edit Freelancer Profile</h1>
          <p className="text-xs text-[#7A7670] mt-0.5">
            Update your public professional credentials, hourly rate, timezone, and project portfolio.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/dashboard/freelancer/profile">
            <Button variant="outline" size="sm" type="button">
              Cancel
            </Button>
          </Link>
          <Button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="bg-[#1A7A4A] hover:bg-[#15633C] text-white font-semibold text-xs shadow-xs"
            size="sm"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5 mr-1.5" /> Save Changes
              </>
            )}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Basic Information & Avatar */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <User className="h-4 w-4 text-[#1B3A6B]" />
            <h2 className="text-sm font-bold text-[#1A1915] uppercase tracking-wider">
              Basic Information &amp; Photo
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 pb-2">
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName || "Freelancer"}
                  className="h-24 w-24 rounded-full object-cover border-2 border-[#1B3A6B] shadow-xs"
                />
              ) : (
                <div className="h-24 w-24 rounded-full bg-blue-50 border-2 border-dashed border-[#1B3A6B]/30 flex items-center justify-center text-[#1B3A6B]">
                  <User className="h-10 w-10 opacity-40" />
                </div>
              )}
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarSelect}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" /> Upload Photo
                </Button>
                {avatarUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    onClick={() => setAvatarUrl("")}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-[#7A7670]">
                PNG, JPG or WEBP (Max 5MB). Professional headshot recommended.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label label-required">Full Legal or Professional Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
                className="input"
                required
              />
            </div>

            <div>
              <label className="label label-required">Professional Headline / Title</label>
              <input
                type="text"
                value={professionalHeadline}
                onChange={(e) => setProfessionalHeadline(e.target.value)}
                placeholder="e.g. Senior Full-Stack Engineer & Next.js Architect"
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">About / Professional Bio</label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Highlight your background, core strengths, past client successes, and technical methodologies..."
              className="input min-h-[110px]"
            />
          </div>
        </div>

        {/* Section 2: Compensation & Availability */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <DollarSign className="h-4 w-4 text-[#1A7A4A]" />
            <h2 className="text-sm font-bold text-[#1A1915] uppercase tracking-wider">
              Rates &amp; Preferred Currency
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Target Hourly Rate</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-xs">
                  {preferredCurrency}
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  placeholder="e.g. 45"
                  className="input pl-14"
                />
              </div>
              <p className="text-[11px] text-[#7A7670] mt-1">
                Leave empty if you only accept fixed milestone contracts.
              </p>
            </div>

            <div>
              <label className="label label-required">Billing Currency</label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="input cursor-pointer"
              >
                <option value="USD">USD ($) — US Dollar</option>
                <option value="EUR">EUR (€) — Euro</option>
                <option value="GBP">GBP (£) — British Pound</option>
                <option value="INR">INR (₹) — Indian Rupee</option>
                <option value="CAD">CAD (CA$) — Canadian Dollar</option>
                <option value="AUD">AUD (A$) — Australian Dollar</option>
                <option value="SGD">SGD (S$) — Singapore Dollar</option>
                <option value="AED">AED (د.إ) — UAE Dirham</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Location, Timezone & Languages */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <Globe className="h-4 w-4 text-[#1B3A6B]" />
            <h2 className="text-sm font-bold text-[#1A1915] uppercase tracking-wider">
              Location, Working Timezone &amp; Languages
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label label-required" htmlFor="country">Country of Residence</label>
              <select
                id="country"
                name="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="input cursor-pointer"
                required
              >
                <option value="India">India</option>
                <option value="United States">United States</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Germany">Germany</option>
                <option value="Canada">Canada</option>
                <option value="Australia">Australia</option>
                <option value="Singapore">Singapore</option>
                <option value="United Arab Emirates">United Arab Emirates</option>
                <option value="Netherlands">Netherlands</option>
                <option value="France">France</option>
                <option value="Japan">Japan</option>
                <option value="Brazil">Brazil</option>
                <option value="Global">Other / Global</option>
              </select>
              <p className="text-[11px] text-[#7A7670] mt-1">
                Your country is stored separately from your working timezone.
              </p>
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
                value={timezone}
                onChange={(newTz, isManual) => {
                  setTimezone(newTz);
                  if (isManual) markTzUserModified();
                }}
                detectedTimezone={detectedTimezone}
                detectedLocation={detectedLocation}
              />

              {detectedTimezone && (
                <div className="mt-2 rounded-lg bg-blue-50/70 border border-blue-200/60 p-2.5 text-xs text-[#1B3A6B] space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-medium">
                      <Clock className="h-3.5 w-3.5 text-[#1A7A4A]" />
                      <span>
                        Timezone: <strong className="text-[#1A1915]">{timezone}</strong>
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
                      ? "Your saved timezone preference is preserved. Use the searchable dropdown above to change it anytime."
                      : `Preselected based on approximate location (${detectedLocation || "network detection"}).`}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Languages Section */}
          <div className="pt-2 border-t border-gray-100 space-y-2">
            <label className="label">Spoken &amp; Written Languages</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newLang}
                onChange={(e) => setNewLang(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddLanguage();
                  }
                }}
                placeholder="e.g. English (Fluent), Spanish (Conversational), Hindi..."
                className="input text-xs"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddLanguage}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {languages.map((lang) => (
                <span
                  key={lang}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-[#1A1915] border border-gray-200"
                >
                  <Languages className="h-3 w-3 text-[#1B3A6B]" />
                  {lang}
                  <button
                    type="button"
                    onClick={() => handleRemoveLanguage(lang)}
                    className="hover:text-red-600 ml-1 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Section 4: Technical Skills */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <Sparkles className="h-4 w-4 text-[#1B3A6B]" />
            <h2 className="text-sm font-bold text-[#1A1915] uppercase tracking-wider">
              Technical Skills &amp; Domain Expertise
            </h2>
          </div>

          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="e.g. React, Next.js, TypeScript, PostgreSQL, Python, Tailwind CSS..."
                className="input text-xs"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddSkill}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Skill
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#1B3A6B] border border-blue-200"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="hover:text-red-600 ml-1 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
              {skills.length === 0 && (
                <p className="text-xs text-gray-400 italic">No skills listed yet. Add your core competencies.</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 5: Work Experience */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#1B3A6B]" />
              <h2 className="text-sm font-bold text-[#1A1915] uppercase tracking-wider">
                Work Experience
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowExpForm(true)}
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Experience
            </Button>
          </div>

          {showExpForm && (
            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3 animate-in fade-in-0 duration-150">
              <h3 className="text-xs font-bold text-[#1B3A6B] uppercase">New Work Experience</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Company name (e.g. Acme Labs)"
                  value={expDraft.company}
                  onChange={(e) => setExpDraft({ ...expDraft, company: e.target.value })}
                  className="input text-xs"
                />
                <input
                  type="text"
                  placeholder="Role / Title (e.g. Senior Frontend Engineer)"
                  value={expDraft.role}
                  onChange={(e) => setExpDraft({ ...expDraft, role: e.target.value })}
                  className="input text-xs"
                />
                <input
                  type="text"
                  placeholder="Duration (e.g. 2021 — Present)"
                  value={expDraft.period}
                  onChange={(e) => setExpDraft({ ...expDraft, period: e.target.value })}
                  className="input text-xs sm:col-span-2"
                />
                <textarea
                  placeholder="Description of duties, technologies used, and business outcomes..."
                  value={expDraft.description}
                  onChange={(e) => setExpDraft({ ...expDraft, description: e.target.value })}
                  className="input text-xs sm:col-span-2"
                  rows={2}
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowExpForm(false)}>
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleAddExperience} className="bg-[#1B3A6B] text-white">
                  Add to Profile
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {experiences.map((exp, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg border border-gray-200 bg-gray-50/50 flex items-start justify-between gap-4"
              >
                <div>
                  <h4 className="text-xs font-bold text-[#1A1915]">{exp.role}</h4>
                  <div className="text-[11px] text-[#7A7670]">
                    {exp.company} • {exp.period || "Present"}
                  </div>
                  {exp.description && (
                    <p className="text-xs text-gray-600 mt-1.5 whitespace-pre-line">{exp.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveExperience(idx)}
                  className="text-gray-400 hover:text-red-600 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {experiences.length === 0 && !showExpForm && (
              <p className="text-xs text-gray-400 italic">No previous employment or contract history listed.</p>
            )}
          </div>
        </div>

        {/* Section 6: Portfolio Projects */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-[#1B3A6B]" />
              <h2 className="text-sm font-bold text-[#1A1915] uppercase tracking-wider">
                Portfolio Projects &amp; Case Studies
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowPortForm(true)}
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Project
            </Button>
          </div>

          {showPortForm && (
            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3 animate-in fade-in-0 duration-150">
              <h3 className="text-xs font-bold text-[#1B3A6B] uppercase">New Portfolio Project</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Project title (e.g. SaaS Analytics Dashboard)"
                  value={portDraft.title}
                  onChange={(e) => setPortDraft({ ...portDraft, title: e.target.value })}
                  className="input text-xs"
                />
                <input
                  type="url"
                  placeholder="Live URL or GitHub repo (e.g. https://github.com/...)"
                  value={portDraft.url}
                  onChange={(e) => setPortDraft({ ...portDraft, url: e.target.value })}
                  className="input text-xs"
                />
                <textarea
                  placeholder="Key features, stack, and architectural decisions..."
                  value={portDraft.description}
                  onChange={(e) => setPortDraft({ ...portDraft, description: e.target.value })}
                  className="input text-xs sm:col-span-2"
                  rows={2}
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowPortForm(false)}>
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleAddPortfolio} className="bg-[#1B3A6B] text-white">
                  Add to Portfolio
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {portfolio.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg border border-gray-200 bg-gray-50/50 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-[#1A1915]">{item.title}</h4>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-[#1B3A6B] hover:underline inline-flex items-center gap-0.5"
                      >
                        <ExternalLink className="h-3 w-3" /> Live
                      </a>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-xs text-gray-600 mt-1 whitespace-pre-line">{item.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePortfolio(idx)}
                  className="text-gray-400 hover:text-red-600 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {portfolio.length === 0 && !showPortForm && (
              <div className="p-6 rounded-xl bg-gray-50/70 border border-dashed border-gray-300 text-center space-y-2">
                <FolderGit2 className="h-7 w-7 text-gray-400 mx-auto" />
                <h4 className="text-xs font-bold text-gray-800">No Showcase Projects Added Yet</h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Showcase your real-world case studies, apps, or design portfolios to boost your profile strength.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPortForm(true)}
                  className="mt-1"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Project
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Section 7: Education */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#1B3A6B]" />
              <h2 className="text-sm font-bold text-[#1A1915] uppercase tracking-wider">
                Education &amp; Credentials
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowEduForm(true)}
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Education
            </Button>
          </div>

          {showEduForm && (
            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3 animate-in fade-in-0 duration-150">
              <h3 className="text-xs font-bold text-[#1B3A6B] uppercase">New Education Entry</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="University / Institution (e.g. MIT, IIT Delhi)"
                  value={eduDraft.institution}
                  onChange={(e) => setEduDraft({ ...eduDraft, institution: e.target.value })}
                  className="input text-xs"
                />
                <input
                  type="text"
                  placeholder="Degree / Major (e.g. B.Tech Computer Science)"
                  value={eduDraft.degree}
                  onChange={(e) => setEduDraft({ ...eduDraft, degree: e.target.value })}
                  className="input text-xs"
                />
                <input
                  type="text"
                  placeholder="Year of Graduation (e.g. 2022)"
                  value={eduDraft.year}
                  onChange={(e) => setEduDraft({ ...eduDraft, year: e.target.value })}
                  className="input text-xs sm:col-span-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowEduForm(false)}>
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleAddEducation} className="bg-[#1B3A6B] text-white">
                  Add Education
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {education.map((edu, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg border border-gray-200 bg-gray-50/50 flex items-start justify-between gap-4"
              >
                <div>
                  <h4 className="text-xs font-bold text-[#1A1915]">{edu.degree}</h4>
                  <div className="text-[11px] text-[#7A7670]">
                    {edu.institution} {edu.year ? `• Class of ${edu.year}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveEducation(idx)}
                  className="text-gray-400 hover:text-red-600 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {education.length === 0 && !showEduForm && (
              <p className="text-xs text-gray-400 italic">No formal education entries added yet.</p>
            )}
          </div>
        </div>

        {/* Bottom Save Action Bar */}
        <div className="card p-4 bg-gray-50 border border-[#E5E3DC] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2 text-xs text-[#7A7670]">
            <CheckCircle2 className="h-4 w-4 text-[#1A7A4A]" />
            <span>Updates are persisted to your public profile immediately upon saving.</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Link href="/dashboard/freelancer/profile" className="w-1/2 sm:w-auto">
              <Button variant="outline" size="sm" type="button" className="w-full">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#1A7A4A] hover:bg-[#15633C] text-white font-semibold text-xs shadow-xs w-1/2 sm:w-auto"
              size="sm"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5 mr-1.5" /> Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

