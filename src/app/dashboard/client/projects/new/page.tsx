"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  createProject,
  getFreelancerProfileById,
  getClientActiveProjects,
  inviteFreelancerToExistingProject,
} from "@/app/actions/projects";
import {
  Briefcase,
  DollarSign,
  Calendar,
  Sparkles,
  Upload,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  Info,
  UserCheck,
  X,
  Send,
  Layers,
  PlusCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useCurrency } from "@/components/providers/CurrencyProvider";

interface SelectedFreelancer {
  id: string;
  userId: string;
  name: string;
  avatarUrl: string | null;
  headline: string;
  bio: string;
  hourlyRate: number;
  currency: string;
  rating: number;
  reviewCount: number;
  completedProjects: number;
  country: string;
  isVerified: boolean;
  skills: string[];
}

interface ClientProject {
  id: string;
  title: string;
  description: string;
  project_type: string;
  budget_min?: number;
  budget_max?: number;
  currency: string;
  status: string;
  created_at: string;
}

function PostNewProjectForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const freelancerParam = searchParams.get("freelancer");
  const { currency: preferredCurrency } = useCurrency();

  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [submittedProject, setSubmittedProject] = React.useState<{
    id: string;
    title: string;
    invitedName?: string;
  } | null>(null);
  const submitLockRef = React.useRef(false);

  const [freelancerLoading, setFreelancerLoading] = React.useState(false);
  const [selectedFreelancer, setSelectedFreelancer] =
    React.useState<SelectedFreelancer | null>(null);
  const [freelancerNotFound, setFreelancerNotFound] = React.useState(false);

  // Existing projects state
  const [existingProjects, setExistingProjects] = React.useState<ClientProject[]>([]);
  const [loadingExisting, setLoadingExisting] = React.useState(false);
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>("");
  const [invitationMessage, setInvitationMessage] = React.useState<string>("");
  const [invitingExisting, setInvitingExisting] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"existing" | "new">("new");

  const [formData, setFormData] = React.useState({
    title: "",
    description: "",
    category_id: "web-development",
    project_type: "fixed" as "fixed" | "hourly",
    budget_min: 1500,
    budget_max: 3500,
    currency: preferredCurrency || "USD",
    experience_level: "intermediate" as "entry" | "intermediate" | "expert",
    deadline: "2026-12-15",
    visibility: "public",
    freelancers_required: 1,
    skills: ["Next.js", "TypeScript", "React"],
  });

  React.useEffect(() => {
    if (preferredCurrency) {
      setFormData((prev) => ({
        ...prev,
        currency: prev.currency === "USD" ? preferredCurrency : prev.currency,
      }));
    }
  }, [preferredCurrency]);

  const [newSkill, setNewSkill] = React.useState("");

  // Fetch freelancer & existing client projects
  React.useEffect(() => {
    if (!freelancerParam) {
      setSelectedFreelancer(null);
      setFreelancerNotFound(false);
      setActiveTab("new");
      return;
    }

    let isMounted = true;
    setFreelancerLoading(true);
    setFreelancerNotFound(false);
    setLoadingExisting(true);

    // 1. Fetch Freelancer
    getFreelancerProfileById(freelancerParam)
      .then((res) => {
        if (!isMounted) return;
        if (res.data) {
          setSelectedFreelancer(res.data);
          if (res.data.skills && res.data.skills.length > 0) {
            setFormData((prev) => ({
              ...prev,
              skills: Array.from(new Set([...prev.skills, ...res.data.skills])),
            }));
          }
        } else {
          setSelectedFreelancer(null);
          setFreelancerNotFound(true);
        }
      })
      .catch(() => {
        if (isMounted) {
          setSelectedFreelancer(null);
          setFreelancerNotFound(true);
        }
      })
      .finally(() => {
        if (isMounted) setFreelancerLoading(false);
      });

    // 2. Fetch Client's Active Projects
    getClientActiveProjects()
      .then((res) => {
        if (!isMounted) return;
        if (res.data && res.data.length > 0) {
          setExistingProjects(res.data);
          setSelectedProjectId(res.data[0].id);
          // If client already has projects, default to "existing" tab for convenience
          setActiveTab("existing");
        } else {
          setExistingProjects([]);
          setActiveTab("new");
        }
      })
      .catch(() => {
        if (isMounted) setExistingProjects([]);
      })
      .finally(() => {
        if (isMounted) setLoadingExisting(false);
      });

    return () => {
      isMounted = false;
    };
  }, [freelancerParam]);

  function handleChange(field: string, value: unknown) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  function addSkill() {
    if (!newSkill.trim()) return;
    const incoming = newSkill
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    setFormData((prev) => ({
      ...prev,
      skills: Array.from(new Set([...prev.skills, ...incoming])),
    }));
    setNewSkill("");
  }

  function removeSkill(skill: string) {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  }

  function removeSelectedFreelancer() {
    setSelectedFreelancer(null);
    setFreelancerNotFound(false);
    setActiveTab("new");
    router.replace("/dashboard/client/projects/new");
  }

  // Handle invitation to an existing project
  async function handleInviteExisting(e: React.FormEvent) {
    e.preventDefault();
    if (submitLockRef.current || invitingExisting) return;
    if (!selectedProjectId) {
      toast.error("Please select a project to invite the freelancer to.");
      return;
    }
    if (!selectedFreelancer) {
      toast.error("No freelancer selected.");
      return;
    }

    submitLockRef.current = true;
    setInvitingExisting(true);
    try {
      const res = await inviteFreelancerToExistingProject({
        projectId: selectedProjectId,
        freelancerId: selectedFreelancer.id,
        message:
          invitationMessage.trim() ||
          `Direct invitation from client for project assignment.`,
      });

      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(
          `Direct invitation sent to ${selectedFreelancer.name} for "${res.projectTitle}"!`
        );
        router.push("/dashboard/client/projects");
        router.refresh();
      }
    } catch {
      toast.error("Network error while sending invitation.");
    } finally {
      submitLockRef.current = false;
      setInvitingExisting(false);
    }
  }

  // AI-Assisted Description Refinement
  function handleGenerateAiDescription() {
    if (!formData.title) {
      toast.error("Please enter a project title first");
      return;
    }
    const candidateContext = selectedFreelancer
      ? ` Targeted Candidate: ${selectedFreelancer.name} (${selectedFreelancer.headline}).`
      : "";

    const template = `Project Scope for: ${formData.title}${candidateContext}

1. Overview & Core Objective:
We are seeking a verified specialist to deliver ${formData.title}. The solution must follow production best practices, accessible design tokens, and robust error handling.

2. Key Deliverables & Responsibilities:
- Architecture specification and modular component design.
- Implementation using: ${formData.skills.join(", ") || "standard modern frameworks"}.
- Unit tests, integration validation, and comprehensive hand-off documentation.

3. Milestone Schedule:
- Milestone 1: Core setup, schema definition, and prototype walkthrough.
- Milestone 2: Feature development and API integrations.
- Milestone 3: QA testing, polish, and deployment sign-off.

4. Candidate Requirements:
- Demonstrated experience and verified WEYVORA assessment credentials.
- Clear, daily milestone communication.`;

    setFormData((prev) => ({ ...prev, description: template }));
    toast.success("Structured project description generated based on your inputs!");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitLockRef.current || loading) return;
    setErrorMessage(null);

    const trimmedTitle = formData.title.trim();
    const trimmedDesc = formData.description.trim();

    if (trimmedTitle.length < 10) {
      const msg = "Title must be at least 10 characters.";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }
    if (trimmedDesc.length < 50) {
      const msg = "Please provide a detailed project description (min 50 characters).";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }
    if (Number(formData.budget_min) < 10 || Number(formData.budget_max) < 10) {
      const msg = "Budget must be at least 10.";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }
    if (Number(formData.budget_min) > Number(formData.budget_max)) {
      const msg = "Minimum budget cannot exceed maximum budget.";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    const pendingSkills = newSkill
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedSkills = Array.from(new Set([...formData.skills, ...pendingSkills]));

    submitLockRef.current = true;
    setLoading(true);
    try {
      const res = await createProject({
        title: trimmedTitle,
        description: trimmedDesc,
        category_id: formData.category_id,
        project_type: formData.project_type,
        budget_min: Number(formData.budget_min),
        budget_max: Number(formData.budget_max),
        currency: formData.currency,
        experience_level: formData.experience_level,
        deadline: formData.deadline,
        visibility: formData.visibility,
        freelancers_required: formData.freelancers_required,
        skills: mergedSkills,
        invited_freelancer_id: selectedFreelancer?.id || null,
        invitation_message: selectedFreelancer
          ? `Direct hiring invitation from client for project: "${trimmedTitle}"`
          : undefined,
      });

      if (res?.error) {
        setErrorMessage(res.error);
        toast.error(res.error);
      } else {
        toast.success("Project submitted! We will contact you within 2 business days.");
        setSubmittedProject({
          id: res?.data?.id || "",
          title: trimmedTitle,
          invitedName: selectedFreelancer?.name,
        });
        router.refresh();
      }
    } catch (err: any) {
      const rawMsg =
        err && typeof err.message === "string" && err.message.trim().length > 0
          ? err.message
          : "Connection error while publishing project. Please refresh the page and try again.";
      setErrorMessage(rawMsg);
      toast.error(rawMsg);
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  }

  const currentlySelectedProject = existingProjects.find(
    (p) => p.id === selectedProjectId
  );

  if (submittedProject) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="card p-8 sm:p-10 bg-white border border-[#E5E3DC] rounded-2xl shadow-xs space-y-6 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <Badge variant="green" size="sm">
              Project Received
            </Badge>
            <h1 className="text-2xl font-bold text-[#1A1915]">
              {submittedProject.title}
            </h1>
            <p className="text-sm font-semibold text-[#1B3A6B]">
              We will personally review your project and contact you within 2 business days.
            </p>
            <p className="text-xs text-[#7A7670] max-w-md mx-auto leading-relaxed">
              Early access is free. Matching is done by our team, and payment is made directly to the freelancer outside WEYVORA.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {submittedProject.id && (
              <Link href={`/dashboard/client/projects/${submittedProject.id}`}>
                <Button variant="primary" size="md">
                  View Project Details
                </Button>
              </Link>
            )}
            <Link href="/dashboard/client/projects">
              <Button variant="secondary" size="md">
                Go to My Projects
              </Button>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => {
                setSubmittedProject(null);
                setFormData((prev) => ({
                  ...prev,
                  title: "",
                  description: "",
                }));
              }}
            >
              Post Another Project
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-[#E5E3DC]">
        <div>
          <Link
            href="/dashboard/client"
            className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1 mb-2"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1915]">
            {selectedFreelancer
              ? `Hire Talent: ${selectedFreelancer.name}`
              : "Post a New Project Listing"}
          </h1>
          <p className="text-xs text-[#7A7670] mt-1">
            {selectedFreelancer
              ? "Invite this freelancer to an existing project, or post a new project."
              : "Early access is free. Matching is done by our team, and payment is made directly to the freelancer outside WEYVORA."}
          </p>
        </div>
      </div>

      {/* Target Freelancer Banner (When ?freelancer=... is present) */}
      {freelancerLoading && (
        <div className="p-4 rounded-xl bg-white border border-[#E5E3DC] flex items-center gap-3 text-xs text-[#7A7670] animate-pulse">
          <div className="w-10 h-10 rounded-full bg-slate-200" />
          <div className="space-y-1 flex-1">
            <div className="h-3 bg-slate-200 rounded w-1/4" />
            <div className="h-2.5 bg-slate-100 rounded w-1/2" />
          </div>
        </div>
      )}

      {selectedFreelancer && (
        <div
          id="target-freelancer-card"
          className="card p-5 bg-[#F0F7FF] border border-[#B8D5F5] rounded-xl shadow-xs space-y-3"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#1B3A6B] text-white flex items-center justify-center font-bold text-sm shrink-0">
                {selectedFreelancer.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    id="target-freelancer-name"
                    className="font-bold text-sm text-[#1A1915]"
                  >
                    {selectedFreelancer.name}
                  </span>
                  {selectedFreelancer.isVerified && (
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-white border-[#B8D5F5] text-[#1B3A6B]"
                    >
                      Verified Pro
                    </Badge>
                  )}
                  <span className="text-xs text-[#7A7670]">
                    ★ {selectedFreelancer.rating} ({selectedFreelancer.reviewCount} reviews)
                  </span>
                </div>
                <p
                  id="target-freelancer-headline"
                  className="text-xs text-[#403E38] font-medium mt-0.5"
                >
                  {selectedFreelancer.headline}
                </p>
                <p className="text-[11px] text-[#7A7670] mt-0.5">
                  {selectedFreelancer.country} • ${selectedFreelancer.hourlyRate}/hr ({selectedFreelancer.currency}) • {selectedFreelancer.completedProjects} contracts completed
                </p>
              </div>
            </div>

            <Button
              id="remove-freelancer-btn"
              type="button"
              variant="outline"
              size="sm"
              onClick={removeSelectedFreelancer}
              className="text-xs border-[#D0E2F7] text-[#7A7670] hover:text-[#1A1915] hover:bg-white"
            >
              <X className="h-3.5 w-3.5 mr-1" /> Remove
            </Button>
          </div>

          <div className="pt-2.5 border-t border-[#D0E2F7] flex items-center gap-2 text-xs text-[#1B3A6B]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#1B3A6B]" />
            <span>
              <strong>Direct Hire Flow:</strong> You can assign an existing project or create a new project listing to invite <strong>{selectedFreelancer.name}</strong>.
            </span>
          </div>
        </div>
      )}

      {freelancerNotFound && (
        <div
          id="freelancer-not-found-notice"
          className="p-3.5 rounded-lg bg-[#FFF8E6] border border-[#F3D687] text-xs text-[#7A5A00] flex items-start gap-2.5"
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">Candidate Not Found:</span> The requested freelancer identifier was not found or is no longer listed in the database. You can proceed with posting this project as an open listing on the public marketplace.
          </div>
          <button
            type="button"
            onClick={() => {
              setFreelancerNotFound(false);
              router.replace("/dashboard/client/projects/new");
            }}
            className="text-[#7A5A00] hover:text-black font-semibold text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Mode Selection Tabs (Only when a freelancer is targeted) */}
      {selectedFreelancer && (
        <div className="flex items-center gap-2 border-b border-[#E5E3DC] pb-2">
          <button
            type="button"
            id="tab-invite-existing"
            onClick={() => setActiveTab("existing")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "existing"
                ? "bg-[#1B3A6B] text-white shadow-xs"
                : "bg-white text-[#57534E] hover:bg-[#F2F1EC] border border-[#E5E3DC]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Invite to Existing Project
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                activeTab === "existing"
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 text-[#57534E]"
              }`}
            >
              {existingProjects.length}
            </span>
          </button>

          <button
            type="button"
            id="tab-create-new"
            onClick={() => setActiveTab("new")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "new"
                ? "bg-[#1B3A6B] text-white shadow-xs"
                : "bg-white text-[#57534E] hover:bg-[#F2F1EC] border border-[#E5E3DC]"
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Post a New Project & Invite
          </button>
        </div>
      )}

      {/* TAB 1: INVITE TO EXISTING PROJECT */}
      {selectedFreelancer && activeTab === "existing" && (
        <div className="card p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-[#1A1915] mb-1">
              Select an Active Project to Invite {selectedFreelancer.name}
            </h2>
            <p className="text-xs text-[#7A7670]">
              Select from your published project listings. The freelancer will receive an instant notification and direct invitation to review the scope and submit a proposal.
            </p>
          </div>

          {loadingExisting ? (
            <div className="p-8 text-center text-xs text-[#7A7670] animate-pulse">
              Loading your active projects...
            </div>
          ) : existingProjects.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F7F6F3] border border-[#E5E3DC] text-center space-y-3">
              <Layers className="h-8 w-8 text-[#7A7670] mx-auto" />
              <p className="text-sm font-semibold text-[#1A1915]">
                No active projects found
              </p>
              <p className="text-xs text-[#7A7670] max-w-md mx-auto">
                You haven&apos;t published any projects yet. Create a new project listing below to invite {selectedFreelancer.name}.
              </p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setActiveTab("new")}
              >
                Create a New Project Now
              </Button>
            </div>
          ) : (
            <form onSubmit={handleInviteExisting} className="space-y-6">
              {/* Project Select Dropdown */}
              <div>
                <label className="label label-required">Choose Project</label>
                <select
                  id="select-existing-project"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="input cursor-pointer"
                  required
                >
                  {existingProjects.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.title} ({proj.currency}{" "}
                      {proj.budget_min && proj.budget_max
                        ? `${proj.budget_min} - ${proj.budget_max}`
                        : proj.budget_min || proj.budget_max || "Negotiable"}
                      ) — [{proj.status.toUpperCase()}]
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Project Summary Card */}
              {currentlySelectedProject && (
                <div className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E5E3DC] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1A1915]">
                      Project Overview
                    </span>
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {currentlySelectedProject.status}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-bold text-[#1A1915]">
                    {currentlySelectedProject.title}
                  </h3>
                  <p className="text-xs text-[#57534E] line-clamp-3">
                    {currentlySelectedProject.description}
                  </p>
                  <div className="flex items-center gap-4 pt-2 text-xs text-[#7A7670]">
                    <span>
                      Budget:{" "}
                      <strong className="text-[#1A1915]">
                        {currentlySelectedProject.currency}{" "}
                        {currentlySelectedProject.budget_min} -{" "}
                        {currentlySelectedProject.budget_max}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Type:{" "}
                      <strong className="text-[#1A1915]">
                        {currentlySelectedProject.project_type === "hourly"
                          ? "Hourly Billing"
                          : "Fixed Price"}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Posted:{" "}
                      <strong className="text-[#1A1915]">
                        {new Date(currentlySelectedProject.created_at).toLocaleDateString()}
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Personalized Invitation Message */}
              <div>
                <label className="label">
                  Personalized Message to {selectedFreelancer.name} (Optional)
                </label>
                <textarea
                  id="invitation-message-input"
                  rows={4}
                  value={invitationMessage}
                  onChange={(e) => setInvitationMessage(e.target.value)}
                  placeholder={`Hi ${selectedFreelancer.name}, I came across your verified profile and would like to invite you to review our project scope and submit a proposal.`}
                  className="input resize-y"
                />
                <p className="text-[11px] text-[#7A7670] mt-1">
                  A personalized note increases candidate response and proposal speed.
                </p>
              </div>

              {/* Action Bar */}
              <div className="pt-4 border-t border-[#E5E3DC] flex items-center justify-between">
                <Link href="/dashboard/client">
                  <Button type="button" variant="ghost" size="sm">
                    Cancel
                  </Button>
                </Link>

                <Button
                  id="send-existing-invitation-btn"
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={invitingExisting}
                  disabled={invitingExisting}
                  className="flex items-center gap-2"
                >
                  <Send className="h-4 w-4" />
                  Send Invitation to {selectedFreelancer.name}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: POST NEW PROJECT (Shown if tab is 'new' or no freelancer selected) */}
      {(!selectedFreelancer || activeTab === "new") && (
        <>
          {errorMessage && (
            <div className="p-3 rounded-lg bg-[#FEF0F0] border border-[#F5A8A8] text-xs text-[#7A1A1A] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Main Form */}
          <form
            noValidate
            onSubmit={handleSubmit}
            className="card p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-6"
          >
            {/* Project Title */}
            <div>
              <label className="label label-required">Project Title</label>
              <input
                id="project-title-input"
                type="text"
                required
                value={formData.title}
                onChange={(e) => handleChange("title", e.target.value)}
                placeholder="e.g. Next.js 15 & Supabase Enterprise Portal Architecture"
                className="input"
              />
              <p className="text-[11px] text-[#7A7670] mt-1">
                Be concise and descriptive of the technical deliverable required.
              </p>
            </div>

            {/* Category & Discipline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label label-required">Category</label>
                <select
                  value={formData.category_id}
                  onChange={(e) => handleChange("category_id", e.target.value)}
                  className="input cursor-pointer"
                >
                  <option value="web-development">Web Development</option>
                  <option value="mobile-development">Mobile Applications</option>
                  <option value="ui-ux-design">UI/UX & Product Design</option>
                  <option value="data-science-ai">Data Science & AI</option>
                  <option value="devops-cloud">DevOps & Cloud Infrastructure</option>
                  <option value="content-writing">Technical Writing & Documentation</option>
                </select>
              </div>

              <div>
                <label className="label label-required">Experience Level</label>
                <select
                  value={formData.experience_level}
                  onChange={(e) => handleChange("experience_level", e.target.value)}
                  className="input cursor-pointer"
                >
                  <option value="entry">Entry Level (Junior)</option>
                  <option value="intermediate">Intermediate (Standard)</option>
                  <option value="expert">Expert / Staff Specialist</option>
                </select>
              </div>
            </div>

            {/* Skills Tagging */}
            <div>
              <label className="label label-required">Required Skills</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="e.g. Docker, Tailwind CSS, PostgreSQL"
                  className="input flex-1"
                />
                <Button type="button" variant="outline" size="sm" onClick={addSkill}>
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {formData.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F2F1EC] text-[#1A1915] border border-[#E5E3DC]"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="text-[#7A7670] hover:text-[#1A1915] font-bold"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Detailed Scope */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label label-required mb-0">
                  Detailed Specification & Milestones
                </label>
                <button
                  type="button"
                  onClick={handleGenerateAiDescription}
                  className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
                >
                  <Sparkles className="h-3 w-3" /> Structure Scope with Assistant
                </button>
              </div>
              <textarea
                id="project-description-input"
                required
                rows={8}
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
                placeholder="Outline the problem statement, key deliverables, technical constraints, testing criteria, and milestone expectations..."
                className="input resize-y"
              />
              <p className="text-[11px] text-[#7A7670] mt-1">
                Minimum 50 characters. Clearly documented milestones prevent scope creep and speed up project approvals.
              </p>
            </div>

            {/* Budget & Payment Terms */}
            <div className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E5E3DC] space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1915]">
                Budget & Milestone Structure
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label label-required">Contract Type</label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={formData.project_type === "fixed" ? "primary" : "outline"}
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => handleChange("project_type", "fixed")}
                    >
                      Fixed Price Milestones
                    </Button>
                    <Button
                      type="button"
                      variant={formData.project_type === "hourly" ? "primary" : "outline"}
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => handleChange("project_type", "hourly")}
                    >
                      Hourly Billing
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label label-required">
                      {formData.project_type === "fixed" ? "Minimum Budget" : "Min Hourly Rate"}
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={formData.budget_min}
                      onChange={(e) => handleChange("budget_min", Number(e.target.value))}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label label-required">
                      {formData.project_type === "fixed" ? "Maximum Budget" : "Max Hourly Rate"}
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={formData.budget_max}
                      onChange={(e) => handleChange("budget_max", Number(e.target.value))}
                      className="input"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="label">Currency</label>
                  <select
                    value={formData.currency}
                    onChange={(e) => handleChange("currency", e.target.value)}
                    className="input cursor-pointer"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="AUD">AUD (A$)</option>
                    <option value="JPY">JPY (¥)</option>
                  </select>
                </div>

                <div>
                  <label className="label">Target Deadline</label>
                  <input
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => handleChange("deadline", e.target.value)}
                    className="input"
                  />
                </div>
              </div>
            </div>

            {/* Submit Bar */}
            <div className="pt-6 border-t border-[#E5E3DC] flex items-center justify-between">
              <Link href="/dashboard/client">
                <Button type="button" variant="ghost" size="sm">
                  Cancel
                </Button>
              </Link>

              <Button
                id="publish-project-submit-btn"
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                disabled={loading}
              >
                {selectedFreelancer
                  ? `Publish & Invite ${selectedFreelancer.name}`
                  : "Publish Project to Marketplace"}
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

export default function PostNewProjectPage() {
  return (
    <React.Suspense
      fallback={
        <div className="max-w-3xl mx-auto p-12 text-center text-xs text-[#7A7670]">
          Loading project editor...
        </div>
      }
    >
      <PostNewProjectForm />
    </React.Suspense>
  );
}
