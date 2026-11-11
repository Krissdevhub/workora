"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SaveProjectButton } from "@/components/freelancer/SaveProjectButton";

interface SavedProjectCardProps {
  project: {
    id: string;
    title: string;
    description?: string;
    budget_min?: number;
    budget_max?: number;
    currency?: string;
    project_type?: string;
    experience_level?: string;
    status?: string;
    proposal_count?: number;
    client?: {
      company_name?: string;
      full_name?: string;
      country?: string;
      is_verified?: boolean;
    };
  };
}

export function SavedProjectCard({ project }: SavedProjectCardProps) {
  const router = useRouter();

  const targetProjectId = project.id;
  const projectDetailUrl = `/dashboard/freelancer/projects/${targetProjectId}`;

  const clientName =
    project.client?.company_name ||
    project.client?.full_name ||
    "Enterprise Client";

  const isHourly = project.project_type === "hourly";
  const budgetMin = Number(project.budget_min || 0);
  const budgetMax = Number(project.budget_max || 0);
  const currency = project.currency || "USD";
  const symbol =
    currency === "EUR"
      ? "€"
      : currency === "GBP"
      ? "£"
      : currency === "INR"
      ? "₹"
      : "$";

  const budgetDisplay = isHourly
    ? budgetMax > 0
      ? `${symbol}${budgetMin} - ${symbol}${budgetMax}/hr`
      : `${symbol}${budgetMin}/hr`
    : budgetMax > 0
    ? `${symbol}${budgetMin.toLocaleString()} - ${symbol}${budgetMax.toLocaleString()}`
    : `${symbol}${budgetMin.toLocaleString()}`;

  function handleCardClick(e: React.MouseEvent<HTMLDivElement>) {
    // If the click originated from an interactive element (buttons, links), do not trigger card navigation
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a")) {
      return;
    }
    router.push(projectDetailUrl);
  }

  return (
    <div
      onClick={handleCardClick}
      data-testid={`saved-project-card-${targetProjectId}`}
      className="card p-6 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B] hover:shadow-sm transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-6 group"
    >
      <div className="space-y-2 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="green" size="sm">
            Open for Proposals
          </Badge>
          <span className="text-xs font-semibold text-[#1A1915] flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5 text-[#7A7670]" />
            {clientName}
          </span>
          {project.client?.country && (
            <>
              <span className="text-xs text-[#7A7670]">•</span>
              <span className="text-xs text-[#7A7670]">{project.client.country}</span>
            </>
          )}
        </div>

        <h2 className="text-lg font-bold text-[#1A1915]">
          <Link
            href={projectDetailUrl}
            className="hover:text-[#1B3A6B] group-hover:text-[#1B3A6B] transition-colors"
          >
            {project.title}
          </Link>
        </h2>

        <p className="text-xs text-[#7A7670] line-clamp-2">
          {project.description || "No description provided."}
        </p>

        <div className="flex items-center gap-4 text-xs text-[#7A7670] pt-1">
          <span>
            Budget: <strong className="text-[#1A1915]">{budgetDisplay}</strong>
          </span>
          <span>•</span>
          <span className="capitalize">{project.project_type || "fixed"} price</span>
          <span>•</span>
          <span>{project.proposal_count || 0} proposals</span>
        </div>
      </div>

      <div className="md:text-right shrink-0 flex items-center md:flex-col gap-3">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <SaveProjectButton projectId={targetProjectId} initialSaved={true} />
          <Link
            href={`/dashboard/freelancer/proposals/new?project=${targetProjectId}`}
            className="w-full md:w-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <Button variant="primary" size="sm" className="w-full">
              Submit Proposal <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

