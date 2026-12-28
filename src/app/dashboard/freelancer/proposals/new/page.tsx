"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  submitProposal,
  getProjectForProposal,
  getFreelancerProposalContext,
  withdrawProposal,
} from "@/app/actions/projects";
import {
  getProposalTemplates,
  saveProposalTemplate,
  type ProposalTemplate,
} from "@/app/actions/freelancer";
import {
  convertCurrency,
  formatCurrency,
  CURRENCIES,
} from "@/lib/currency";
import {
  DollarSign,
  Clock,
  ChevronLeft,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Inbox,
  Search,
  Bookmark,
  FileText,
  Sparkles,
  X,
  UserCheck,
  AlertTriangle,
  Info,
  Check,
} from "lucide-react";
import { toast } from "sonner";

interface FreelancerContext {
  id: string;
  fullName: string;
  verificationStatus: string;
  isVerified: boolean;
  rating: number;
  reviewCount: number;
  preferredCurrency: string;
  hourlyRate: number | null;
  certificates: Array<{
    certificateId: string;
    skillName: string;
    score: number;
    createdAt: string;
  }>;
}

function SubmitProposalForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams?.get("project") || "";

  const [loadingProject, setLoadingProject] = React.useState(true);
  const [project, setProject] = React.useState<any>(null);
  const [existingProposal, setExistingProposal] = React.useState<{
    id: string;
    status: string;
    bid_amount: number;
    currency: string;
    delivery_days: number;
    submitted_at: string;
  } | null>(null);
  const [withdrawing, setWithdrawing] = React.useState(false);

  const [loadingFreelancer, setLoadingFreelancer] = React.useState(true);
  const [freelancerProfile, setFreelancerProfile] = React.useState<FreelancerContext | null>(null);

  const [bidAmount, setBidAmount] = React.useState<number>(0);
  const [currency, setCurrency] = React.useState<string>("USD");
  const [deliveryDays, setDeliveryDays] = React.useState<number>(14);
  const [coverLetter, setCoverLetter] = React.useState<string>("");
  const [submitting, setSubmitting] = React.useState<boolean>(false);

  // Proposal Templates State
  const [templates, setTemplates] = React.useState<ProposalTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = React.useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string>("");
  const [saveTemplateModalOpen, setSaveTemplateModalOpen] = React.useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = React.useState("");
  const [isSavingTemplate, setIsSavingTemplate] = React.useState(false);

  // Load Freelancer Profile & Verification Context
  React.useEffect(() => {
    async function loadFreelancer() {
      setLoadingFreelancer(true);
      try {
        const res = await getFreelancerProposalContext();
        if (res?.freelancer) {
          setFreelancerProfile(res.freelancer);
          if (res.freelancer.preferredCurrency) {
            setCurrency(res.freelancer.preferredCurrency);
          }
        }
      } catch (err) {
        console.error("Failed to load freelancer profile context:", err);
      } finally {
        setLoadingFreelancer(false);
      }
    }
    loadFreelancer();
  }, []);

  // Load Saved Templates for authenticated freelancer
  React.useEffect(() => {
    async function loadTemplates() {
      setLoadingTemplates(true);
      try {
        const res = await getProposalTemplates();
        if (res?.templates) {
          setTemplates(res.templates);
        }
      } catch (err) {
        console.error("Failed to load proposal templates:", err);
      } finally {
        setLoadingTemplates(false);
      }
    }
    loadTemplates();
  }, []);

  // Load Project Terms
  React.useEffect(() => {
    async function loadProject() {
      if (!projectId) {
        setLoadingProject(false);
        return;
      }

      try {
        const res: any = await getProjectForProposal(projectId);
        if (res.existingProposal) {
          setExistingProposal(res.existingProposal);
        }
        if (res.data) {
          setProject(res.data);
          const initialProjectCurrency = res.data.currency || "USD";
          const rawInitial = Number(res.data.budget_min || res.data.budget_max || 50);
          
          // Align currency and amount
          setCurrency(initialProjectCurrency);
          setBidAmount(rawInitial);
        }
      } catch (err) {
        console.error("Failed to load project details:", err);
      } finally {
        setLoadingProject(false);
      }
    }
    loadProject();
  }, [projectId]);

  // Handle Currency Selection with Automatic Conversion
  function handleCurrencyChange(newCurrency: string) {
    if (newCurrency === currency) return;
    const currentBid = Number(bidAmount || 0);
    if (currentBid > 0) {
      const converted = convertCurrency(currentBid, currency, newCurrency);
      const rounded = Math.round(converted * 100) / 100;
      setBidAmount(rounded);
    }
    setCurrency(newCurrency);
  }

  function handleSelectTemplate(templateId: string) {
    setSelectedTemplateId(templateId);
    if (!templateId) return;
    const t = templates.find((item) => item.id === templateId);
    if (t) {
      setCoverLetter(t.coverLetter);
      if (t.defaultDeliveryDays) {
        setDeliveryDays(t.defaultDeliveryDays);
      }
      toast.success(`Loaded saved template: "${t.title}"`);
    }
  }

  async function handleSaveNewTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTemplateTitle.trim()) {
      toast.error("Please enter a name for this template.");
      return;
    }
    if (coverLetter.trim().length < 20) {
      toast.error("Cover letter must be at least 20 characters to save as a template.");
      return;
    }

    setIsSavingTemplate(true);
    try {
      const res = await saveProposalTemplate(
        newTemplateTitle.trim(),
        coverLetter.trim(),
        deliveryDays
      );
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Template saved to your account! Available for all future proposals.");
        setSaveTemplateModalOpen(false);
        setNewTemplateTitle("");
        const refreshed = await getProposalTemplates();
        if (refreshed?.templates) setTemplates(refreshed.templates);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to save template.");
    } finally {
      setIsSavingTemplate(false);
    }
  }

  // Accurate 5% Commission & Net Calculations
  const numericBid = Number(bidAmount || 0);
  const platformFee = Math.round(numericBid * 0.05 * 100) / 100;
  const netEarnings = Math.max(0, Math.round((numericBid - platformFee) * 100) / 100);

  const isHourly = project?.project_type === "hourly";

  // Budget Alignment & Pricing Model Analysis
  const projectCurrency = project?.currency || "USD";
  const projectMinInSelected = project?.budget_min
    ? convertCurrency(project.budget_min, projectCurrency, currency)
    : null;
  const projectMaxInSelected = project?.budget_max
    ? convertCurrency(project.budget_max, projectCurrency, currency)
    : null;

  // Real-time conversion reference when bidding in a different currency
  const equivalentInProjectCurrency =
    project && currency !== projectCurrency && numericBid > 0
      ? convertCurrency(numericBid, currency, projectCurrency)
      : null;

  let budgetWarning: string | null = null;
  if (projectMaxInSelected && numericBid > projectMaxInSelected * 1.5) {
    budgetWarning = isHourly
      ? `Your rate of ${currency} ${numericBid.toFixed(2)}/hr is more than 50% above the client's stated maximum hourly budget (${currency} ${Math.round(projectMaxInSelected)}/hr). Please confirm you entered an hourly rate, not a fixed total.`
      : `Your bid of ${currency} ${numericBid.toFixed(2)} is more than 50% above the client's stated maximum budget (${currency} ${Math.round(projectMaxInSelected)}).`;
  } else if (projectMinInSelected && numericBid < projectMinInSelected * 0.4 && numericBid > 0) {
    budgetWarning = `Your bid of ${currency} ${numericBid.toFixed(2)} is significantly below the client's stated minimum budget (${currency} ${Math.round(projectMinInSelected)}).`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) {
      toast.error("No project selected.");
      return;
    }

    if (numericBid <= 0) {
      toast.error("Please enter a valid bid amount greater than zero.");
      return;
    }

    if (coverLetter.trim().length < 50) {
      toast.error(
        `Please provide a more detailed cover letter (${50 - coverLetter.trim().length} more characters required to reach the 50-character minimum).`
      );
      return;
    }

    // Validate that bid amount respects client's budget ceiling
    if (projectMaxInSelected && numericBid > projectMaxInSelected * 2.5) {
      toast.error(
        `Your bid (${currency} ${numericBid}) exceeds 250% of the client's stated maximum budget. Please align your proposal with the client's project scope.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitProposal(projectId, {
        bid_amount: numericBid,
        currency,
        delivery_days: deliveryDays,
        cover_letter: coverLetter,
      });

      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Proposal successfully submitted to client!");
        router.push("/dashboard/freelancer/proposals");
        router.refresh();
      }
    } catch {
      toast.error("Failed to submit proposal. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWithdrawExisting() {
    if (!existingProposal?.id) return;
    setWithdrawing(true);
    try {
      const res = await withdrawProposal(existingProposal.id);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Previous proposal withdrawn. You can now submit a new bid.");
      setExistingProposal(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to withdraw proposal.");
    } finally {
      setWithdrawing(false);
    }
  }

  if (loadingProject || loadingFreelancer) {
    return (
      <div className="py-24 text-center space-y-3">
        <Loader2 className="h-7 w-7 text-blue-700 animate-spin mx-auto" />
        <p className="text-xs text-gray-500">Loading project terms and proposal form...</p>
      </div>
    );
  }

  if (!projectId || !project) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1B3A6B]">
            <Inbox className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1A1915]">
              No project selected
            </h2>
            <p className="text-xs text-[#7A7670] max-w-sm mx-auto mt-1">
              Please choose an open contract from the marketplace to submit your proposal.
            </p>
          </div>
          <div className="pt-2">
            <Link href="/dashboard/freelancer/projects">
              <Button variant="primary" size="sm">
                <Search className="h-3.5 w-3.5 mr-1.5" /> Browse Open Projects
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (existingProposal && existingProposal.status !== "withdrawn") {
    const canWithdraw = ["pending", "submitted", "under_review", "shortlisted"].includes(
      existingProposal.status
    );
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="card p-8 sm:p-10 bg-white border border-[#E5E3DC] space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1B3A6B] shrink-0">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 uppercase">
                Active Bid: {existingProposal.status}
              </span>
              <h2 className="text-lg font-bold text-[#1A1915]">
                Proposal Already Submitted
              </h2>
              <p className="text-xs text-[#4A4740] leading-relaxed">
                You already have an active proposal on <strong>{project.title}</strong>. You cannot submit a second bid on the same project unless your previous proposal is withdrawn.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-[#7A7670] block">Submitted Bid</span>
              <span className="font-bold text-[#1A1915] font-mono">
                {existingProposal.currency || "USD"} {Number(existingProposal.bid_amount || 0).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[#7A7670] block">Delivery Timeline</span>
              <span className="font-bold text-[#1A1915]">
                {existingProposal.delivery_days} days
              </span>
            </div>
            <div>
              <span className="text-[#7A7670] block">Submitted On</span>
              <span className="font-bold text-[#1A1915]">
                {existingProposal.submitted_at
                  ? new Date(existingProposal.submitted_at).toLocaleDateString()
                  : "Recently"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href={`/dashboard/freelancer/projects/${projectId}`}
              className="text-xs font-semibold text-[#1B3A6B] hover:underline inline-flex items-center gap-1"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Back to Project
            </Link>

            <div className="flex items-center gap-2.5 flex-wrap">
              <Link href="/dashboard/freelancer/proposals">
                <Button variant="outline" size="sm">
                  View My Proposals
                </Button>
              </Link>
              {canWithdraw && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleWithdrawExisting}
                  disabled={withdrawing}
                  className="bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                >
                  {withdrawing ? "Withdrawing..." : "Withdraw Last Bid & Re-bid"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const clientName =
    project.client_profiles?.company_name ||
    project.client_profiles?.full_name ||
    "Confidential Client";

  const budgetMin = Number(project.budget_min || 0);
  const budgetMax = Number(project.budget_max || 0);
  const projectBudgetDisplay = budgetMax > 0
    ? `$${budgetMin.toLocaleString()} - $${budgetMax.toLocaleString()} ${project.currency || "USD"}${isHourly ? "/hr" : ""}`
    : `$${budgetMin.toLocaleString()} ${project.currency || "USD"}${isHourly ? "/hr" : ""}`;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <Link
          href={`/dashboard/freelancer/projects/${project.id}`}
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1 mb-2"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Project Details
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#1A1915]">
          Submit Your Proposal
        </h1>
        <p className="text-xs text-[#7A7670] mt-1">
          Zero connects or bidding fees. Workora applies a flat 5% platform service fee only upon approved milestone disbursements.
        </p>
      </div>

      {/* Target Project Overview Card */}
      <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="green" size="sm">
            {project.status === "published" ? "Open for Proposals" : project.status || "Published"}
          </Badge>
          <span className="font-semibold text-gray-900 flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5 text-gray-500" />
            {clientName}
          </span>
          {project.client_profiles?.country && (
            <>
              <span className="text-gray-400">•</span>
              <span className="text-gray-500">{project.client_profiles.country}</span>
            </>
          )}
        </div>

        <h2 className="text-lg font-bold text-gray-900 leading-snug">
          {project.title}
        </h2>

        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 pt-1">
          <span>
            Client Budget: <strong className="text-gray-900">{projectBudgetDisplay}</strong>
          </span>
          <span>•</span>
          <span className="capitalize font-medium">
            {isHourly ? "Hourly Engagement" : "Fixed Price Project"}
          </span>
          <span>•</span>
          <span className="capitalize">
            {project.experience_level ? `${project.experience_level} Level` : "All levels"}
          </span>
        </div>
      </div>

      {/* Authenticated Freelancer Verification & Credentials Card */}
      <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 text-[#1B3A6B]" />
            Your Verification &amp; Account Credentials
          </span>
          {freelancerProfile?.isVerified ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" /> Identity Verified Freelancer
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-600 border border-gray-200">
              <AlertCircle className="h-3.5 w-3.5 text-gray-400" /> Self-Attested Account
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-gray-500 block text-[11px] mb-0.5">Verification Status:</span>
            {freelancerProfile?.isVerified ? (
              <p className="text-emerald-700 font-medium">
                Verified Profile — Government identity verified by Workora.
              </p>
            ) : (
              <p className="text-gray-600">
                Self-Attested Account. Identity verification is pending or unsubmitted.
              </p>
            )}
          </div>

          <div>
            <span className="text-gray-500 block text-[11px] mb-0.5">Verified Skill Assessments:</span>
            {freelancerProfile?.certificates && freelancerProfile.certificates.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {freelancerProfile.certificates.map((cert) => (
                  <span
                    key={cert.certificateId}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-blue-50 text-blue-800 border border-blue-200 font-semibold"
                  >
                    <Check className="h-3 w-3 text-blue-600" />
                    {cert.skillName} ({cert.score}%)
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 italic">
                No completed skill assessments on record. Your proposal will be evaluated on your cover letter and portfolio.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Proposal Submission Form */}
      <form onSubmit={handleSubmit} className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        {/* Bid Terms Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Bid Amount */}
          <div>
            <label className="label label-required text-xs font-semibold text-gray-700 block mb-1">
              {isHourly ? "Your Hourly Rate" : "Your Total Bid Amount"}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-bold text-gray-500">
                {currency}
              </span>
              <input
                type="number"
                step="any"
                min={1}
                required
                value={bidAmount || ""}
                onChange={(e) => setBidAmount(Number(e.target.value))}
                className="input pl-14 font-bold text-xs"
                placeholder={isHourly ? "e.g. 35" : "e.g. 1500"}
              />
            </div>
            <span className="text-[10px] text-gray-500 mt-1 block">
              {isHourly ? "Rate billed per hour worked" : "Fixed total for all deliverables"}
            </span>
          </div>

          {/* Currency Selector with Automatic Conversion */}
          <div>
            <label className="label label-required text-xs font-semibold text-gray-700 block mb-1">
              Proposal Currency
            </label>
            <select
              value={currency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="input cursor-pointer text-xs"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) – {c.name}
                </option>
              ))}
            </select>
            <span className="text-[10px] text-gray-500 mt-1 block">
              Auto-converts bid based on standard rates
            </span>
          </div>

          {/* Engagement Duration / Delivery Days */}
          <div>
            <label className="label label-required text-xs font-semibold text-gray-700 block mb-1">
              {isHourly ? "Estimated Engagement Duration (Days)" : "Estimated Delivery (Days)"}
            </label>
            <div className="relative">
              <Clock className="h-4 w-4 text-[#7A7670] absolute left-3 top-2.5" />
              <input
                type="number"
                min={1}
                max={365}
                required
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(Number(e.target.value))}
                className="input pl-9 text-xs"
                placeholder="14"
              />
            </div>
            <span className="text-[10px] text-gray-500 mt-1 block">
              {isHourly ? "Expected duration of hourly contract" : "Days to complete deliverables"}
            </span>
          </div>
        </div>

        {/* Real-time Currency Conversion Notice (if different from project) */}
        {equivalentInProjectCurrency !== null && (
          <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
            <Info className="h-4 w-4 text-blue-600 shrink-0" />
            <span>
              Your bid of <strong>{currency} {numericBid.toFixed(2)}</strong> converts to approximately{" "}
              <strong>{formatCurrency(equivalentInProjectCurrency, projectCurrency)}</strong> in the client&apos;s stated project currency.
            </span>
          </div>
        )}

        {/* Real-time Budget Alignment Warning */}
        {budgetWarning && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{budgetWarning}</span>
          </div>
        )}

        {/* 5% Platform Fee Transparency Breakdown */}
        <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DC] text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[#7A7670]">
              {isHourly ? "Gross Client Hourly Invoicing:" : "Gross Client Invoice Bid:"}
            </span>
            <span className="font-bold text-[#1A1915]">
              {currency} {numericBid.toFixed(2)}{isHourly ? "/hr" : ""}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#7A1A1A]">
            <span>Workora Flat Platform Take-Rate (5.0%):</span>
            <span className="font-semibold">
              - {currency} {platformFee.toFixed(2)}{isHourly ? "/hr" : ""}
            </span>
          </div>
          <div className="pt-2 border-t border-[#E5E3DC] flex items-center justify-between text-sm">
            <span className="font-bold text-[#1A1915]">
              {isHourly ? "Net Freelancer Hourly Earnings:" : "Net Freelancer Take-Home:"}
            </span>
            <span className="font-extrabold text-[#1A7A4A]">
              {currency} {netEarnings.toFixed(2)}{isHourly ? "/hr" : ""}
            </span>
          </div>
        </div>

        {/* Cover Letter with Authenticated Saved Templates */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="label label-required text-xs font-semibold text-gray-700 block">
              Cover Letter &amp; Technical Approach (Min 50 characters)
            </label>

            {/* Template Selector Controls (Only authenticated freelancer's templates) */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs">
                <Bookmark className="h-3.5 w-3.5 text-[#1B3A6B]" />
                <select
                  value={selectedTemplateId}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  disabled={loadingTemplates}
                  className="text-xs border border-gray-200 rounded-lg px-2.5 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium text-gray-700 cursor-pointer"
                >
                  <option value="">
                    {loadingTemplates
                      ? "Loading your templates..."
                      : templates.length === 0
                      ? "No saved templates on account"
                      : `Load Saved Template (${templates.length})...`}
                  </option>
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.title} ({tpl.defaultDeliveryDays}d)
                    </option>
                  ))}
                </select>
              </div>

              {coverLetter.trim().length >= 20 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNewTemplateTitle(`Template - ${project.title.slice(0, 25)}`);
                    setSaveTemplateModalOpen(true);
                  }}
                  className="text-[11px] h-7 px-2 text-[#1B3A6B] hover:bg-blue-50"
                >
                  <Sparkles className="h-3 w-3 mr-1" /> Save as Template
                </Button>
              )}
            </div>
          </div>

          <textarea
            rows={7}
            required
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            placeholder="Explain your architectural approach, deliverable milestones, and relevant experience matching this project scope..."
            className="input min-h-[140px] text-xs leading-relaxed"
          />

          {/* Live Cover Letter Validation Feedback */}
          <div className="flex flex-wrap items-center justify-between text-[11px] pt-1">
            {coverLetter.trim().length < 50 ? (
              <span className="text-amber-700 font-medium flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                {50 - coverLetter.trim().length} more character{50 - coverLetter.trim().length === 1 ? "" : "s"} required (minimum 50 characters)
              </span>
            ) : (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Character minimum met ({coverLetter.trim().length} characters)
              </span>
            )}

            {selectedTemplateId && (
              <span className="text-blue-700 font-medium">
                ✓ Template loaded (you may customize before submitting)
              </span>
            )}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-[#E5E3DC] flex items-center justify-between">
          <Link href={`/dashboard/freelancer/projects/${project.id}`}>
            <Button type="button" variant="ghost" size="sm">
              Cancel
            </Button>
          </Link>

          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            className="bg-[#1B3A6B] text-white hover:bg-[#152e55]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Submitting Proposal...
              </>
            ) : (
              "Submit Proposal to Client"
            )}
          </Button>
        </div>
      </form>

      {/* Save Proposal Template Modal */}
      {saveTemplateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-[#1B3A6B]" />
                <h3 className="font-bold text-sm text-gray-900">
                  Save Proposal Template
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !isSavingTemplate && setSaveTemplateModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                disabled={isSavingTemplate}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewTemplate} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  required
                  value={newTemplateTitle}
                  onChange={(e) => setNewTemplateTitle(e.target.value)}
                  placeholder="e.g. Next.js Architecture Proposal"
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  {isHourly ? "Default Engagement Duration (Days)" : "Default Estimated Delivery (Days)"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={deliveryDays}
                  onChange={(e) => setDeliveryDays(Number(e.target.value))}
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                />
              </div>

              <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-100 text-[11px] text-blue-900 leading-relaxed">
                This will save your current cover letter text to your personal account so you can reuse or customize it across any future marketplace proposals.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSaveTemplateModalOpen(false)}
                  disabled={isSavingTemplate}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSavingTemplate}
                  className="bg-[#1B3A6B] hover:bg-[#152e55] text-white"
                >
                  {isSavingTemplate ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save Template"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SubmitProposalPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-[#7A7670]">Loading proposal form...</div>}>
      <SubmitProposalForm />
    </React.Suspense>
  );
}
