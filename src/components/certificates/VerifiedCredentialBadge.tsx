"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldCheck, Award, ExternalLink, ChevronDown, CheckCircle2 } from "lucide-react";
import { getCompactCredentialTitle, getAssessmentCredentialTitle } from "@/lib/certificates/credentialTitles";

export interface CompactCredential {
  certificateId: string;
  skillName: string;
  score?: number;
  grade?: string;
  status?: string;
  issuedAt?: string;
}

interface VerifiedCredentialBadgeProps {
  credentials?: CompactCredential[];
  maxVisible?: number;
  className?: string;
  showScore?: boolean;
}

/**
 * Reusable Marketplace Credential Badge Component
 * Displays compact badges on talent discovery cards, proposal applicants, and search results.
 * Clicking a badge opens the public verification page.
 */
export function VerifiedCredentialBadge({
  credentials = [],
  maxVisible = 2,
  className = "",
  showScore = false,
}: VerifiedCredentialBadgeProps) {
  const [showAll, setShowAll] = React.useState(false);

  // 1. Strictly filter to active/valid credentials
  const validCredentials = React.useMemo(() => {
    // Deduplicate by skillName keeping the latest / highest score
    const map = new Map<string, CompactCredential>();
    (credentials || []).forEach((c) => {
      if (c.status && c.status !== "active") return;
      const key = (c.skillName || "").toLowerCase();
      if (!map.has(key) || (c.score || 0) > (map.get(key)?.score || 0)) {
        map.set(key, c);
      }
    });
    return Array.from(map.values());
  }, [credentials]);

  if (validCredentials.length === 0) {
    return null;
  }

  const visibleList = showAll ? validCredentials : validCredentials.slice(0, maxVisible);
  const remainingCount = validCredentials.length - maxVisible;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {visibleList.map((cert) => {
        const compactTitle = getCompactCredentialTitle(cert.skillName);
        const fullTitle = getAssessmentCredentialTitle(cert.skillName);

        return (
          <Link
            key={cert.certificateId}
            href={`/verify/certificate/${cert.certificateId}`}
            title={`View Public Credential: ${fullTitle} (Score: ${cert.score || "Verified"}%)`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#F0F9F4] hover:bg-[#e2f5eb] text-[#1A7A4A] border border-[#A7D9BC] transition-all shadow-2xs group cursor-pointer"
          >
            <ShieldCheck className="h-3 w-3 text-[#1A7A4A] shrink-0" />
            <span className="truncate max-w-[170px] sm:max-w-[200px]">
              {compactTitle}
            </span>
            {showScore && cert.score && (
              <span className="text-[10px] text-[#1A7A4A]/80 font-mono font-medium">
                {cert.score}%
              </span>
            )}
            <ExternalLink className="h-2.5 w-2.5 text-[#1A7A4A]/60 opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
        );
      })}

      {!showAll && remainingCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowAll(true);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold text-[#1B3A6B] bg-[#F0F5FD] border border-[#C5D2E8] hover:bg-[#e4edfa] transition-colors cursor-pointer"
        >
          +{remainingCount} credential{remainingCount === 1 ? "" : "s"}
        </button>
      )}

      {showAll && remainingCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowAll(false);
          }}
          className="text-[10px] font-semibold text-[#7A7670] hover:text-[#1A1915] ml-1 underline cursor-pointer"
        >
          Show less
        </button>
      )}
    </div>
  );
}

