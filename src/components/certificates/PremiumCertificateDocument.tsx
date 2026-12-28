"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Award,
  QrCode,
  Share2,
  Download,
  Printer,
  Copy,
  Check,
  ExternalLink,
  ShieldAlert,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { CertificateSignatureConfig } from "@/app/actions/assessments";

export interface PremiumCertificateData {
  id?: string;
  certificateId: string;
  candidateName: string;
  skillName: string;
  score: number;
  percentage?: number;
  grade: string;
  achievementLevel?: string;
  issuedAt: string;
  issuedDateFormatted: string;
  status: "active" | "revoked" | "expired";
  revokedAt?: string | null;
  revokedReason?: string | null;
  verificationUrl: string;
  qrCodeDataUrl?: string;
  signatures?: CertificateSignatureConfig;
}

interface PremiumCertificateDocumentProps {
  certificate: PremiumCertificateData;
  isPublicView?: boolean;
}

export function PremiumCertificateDocument({
  certificate,
  isPublicView = true,
}: PremiumCertificateDocumentProps) {
  const [isGeneratingPdf, setIsGeneratingPdf] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedShareText, setCopiedShareText] = React.useState(false);
  const [showSharePanel, setShowSharePanel] = React.useState(false);

  const isValid = certificate.status === "active";
  const isRevoked = certificate.status === "revoked";

  // Official Achievement Description for LinkedIn
  const shareText = `Excited to share that I have successfully earned my WEYVORA Verified Skill Certificate in ${certificate.skillName} with a score of ${certificate.score}% (${certificate.grade}).\n\nCredential independently verifiable through WEYVORA's Public Credential Registry: ${certificate.verificationUrl}`;

  // Server-Authoritative PDF Download
  async function handleDownloadPdf() {
    setIsGeneratingPdf(true);
    toast.info("Downloading official certificate PDF...");

    try {
      const response = await fetch(
        `/api/certificates/${certificate.certificateId}/download`
      );
      if (!response.ok) {
        throw new Error("Server PDF compilation failed");
      }
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `WEYVORA-Certificate-${certificate.certificateId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
      toast.success("Certificate PDF downloaded successfully!");
    } catch (err: any) {
      console.error("PDF download error:", err);
      // Fallback: direct window download trigger
      window.location.href = `/api/certificates/${certificate.certificateId}/download`;
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  // Native Print
  function handlePrint() {
    window.print();
  }

  // Copy Verification Link
  function handleCopyLink() {
    navigator.clipboard.writeText(certificate.verificationUrl);
    setCopiedLink(true);
    toast.success("Public verification URL copied to clipboard!");
    setTimeout(() => setCopiedLink(false), 2000);
  }

  // Copy LinkedIn Achievement Text
  function handleCopyShareText() {
    navigator.clipboard.writeText(shareText);
    setCopiedShareText(true);
    toast.success("Professional achievement description copied to clipboard!");
    setTimeout(() => setCopiedShareText(false), 2500);
  }

  const issueDateObj = new Date(certificate.issuedAt || Date.now());
  const issueYear = issueDateObj.getFullYear();
  const issueMonth = issueDateObj.getMonth() + 1;
  const linkedInAddCertUrl = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
    `WEYVORA Certified — ${certificate.skillName}`
  )}&organizationName=WEYVORA&issueYear=${issueYear}&issueMonth=${issueMonth}&certUrl=${encodeURIComponent(
    certificate.verificationUrl
  )}&certId=${encodeURIComponent(certificate.certificateId)}`;

  const primarySig = certificate.signatures?.primary || {
    name: "Krishna Pandey",
    title: "Founder, KrissDevHub Technologies / WEYVORA",
    organization: "WEYVORA Credential Directorate",
    imageUrl: null,
    isConfigured: true,
  };

  const secondarySig = certificate.signatures?.secondary?.isConfigured
    ? certificate.signatures.secondary
    : null;

  const evaluatorSig = certificate.signatures?.evaluator?.isConfigured
    ? certificate.signatures.evaluator
    : null;

  return (
    <div className="space-y-6">
      {/* Revocation Warning Alert (if revoked) */}
      {isRevoked && (
        <div className="rounded-xl border-2 border-red-300 bg-red-50 p-4 sm:p-5 flex items-start gap-3.5 text-red-900 shadow-xs print:hidden">
          <ShieldAlert className="h-6 w-6 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold uppercase tracking-wider text-red-800">
              Official Notice: Credential Revoked
            </h3>
            <p className="text-xs text-red-700 leading-relaxed">
              This certificate record was revoked on{" "}
              {certificate.revokedAt
                ? new Date(certificate.revokedAt).toLocaleDateString()
                : "record"}{" "}
              by the WEYVORA Credential Registry.
              {certificate.revokedReason && ` Reason: ${certificate.revokedReason}`}
            </p>
          </div>
        </div>
      )}

      {/* Main Institution-Grade Certificate Canvas */}
      <div
        id="weyvora-official-certificate"
        className="w-full bg-[#FAF9F5] rounded-2xl shadow-xl border-8 border-[#0D1B3E] p-6 sm:p-10 md:p-14 relative overflow-hidden select-none transition-all print:border-8 print:p-8 print:shadow-none print:w-full print:rounded-none"
        style={{
          boxShadow: "0 20px 40px -15px rgba(13, 27, 62, 0.15)",
        }}
      >
        {/* Subtle Decorative Guilloche Outer Border */}
        <div className="absolute inset-2 border-2 border-[#C8A261]/60 pointer-events-none rounded-xl" />
        <div className="absolute inset-3 border border-[#0D1B3E]/20 pointer-events-none rounded-lg" />

        {/* Ornate Corner Accents */}
        <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-[#C8A261] pointer-events-none" />
        <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-[#C8A261] pointer-events-none" />
        <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-[#C8A261] pointer-events-none" />
        <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-[#C8A261] pointer-events-none" />

        {/* Watermark Emblem Backdrop */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.035]">
          <div className="w-96 h-96 rounded-full border-16 border-[#0D1B3E] flex items-center justify-center font-black text-9xl text-[#0D1B3E]">
            W
          </div>
        </div>

        {/* Certificate Content Container */}
        <div className="relative z-10 space-y-6 sm:space-y-8 text-center">
          {/* Header Brand Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-[#0D1B3E]/15">
            {/* WEYVORA Brand with Actual Project Logo Asset */}
            <div className="flex items-center gap-3 text-left">
              <div className="relative h-11 w-11 rounded-xl bg-white border border-[#E5E3DC] p-1.5 shadow-2xs flex items-center justify-center shrink-0">
                <img
                  src="/images/logo-icon.png"
                  alt="WEYVORA Logo"
                  className="h-full w-auto object-contain"
                />
              </div>
              <div>
                <span className="text-xl font-black text-[#0D1B3E] tracking-tight block leading-tight font-sans">
                  WEYVORA
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#7A7670] block">
                  Global Credential Registry
                </span>
              </div>
            </div>

            {/* Credential Status Pill & Ledger Ref */}
            <div className="flex flex-col sm:items-end gap-1">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isValid
                    ? "bg-[#F0F9F4] text-[#1A7A4A] border border-[#A7D9BC]"
                    : isRevoked
                    ? "bg-red-50 text-red-700 border border-red-200"
                    : "bg-gray-100 text-gray-700 border border-gray-200"
                }`}
              >
                {isValid ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1A7A4A]" />
                    <span>Valid &amp; Authenticated</span>
                  </>
                ) : isRevoked ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
                    <span>Revoked Credential</span>
                  </>
                ) : (
                  <span>Status: {certificate.status}</span>
                )}
              </div>
              <span className="font-mono text-[11px] text-[#7A7670]">
                Ledger Ref: {certificate.certificateId}
              </span>
            </div>
          </div>

          {/* Heading */}
          <div className="space-y-2 pt-2">
            <span className="text-xs uppercase font-bold tracking-[0.25em] text-[#C8A261] block">
              Official Assessment Certificate
            </span>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#0D1B3E] tracking-tight uppercase font-serif">
              Certificate of Verified Skill Proficiency
            </h1>
            <p className="text-xs sm:text-sm text-[#7A7670] font-medium tracking-wide">
              Official accreditation issued under the WEYVORA Proctored Examination Standard
            </p>
          </div>

          {/* Recipient Section */}
          <div className="py-2 space-y-2">
            <p className="text-xs sm:text-sm uppercase font-semibold tracking-widest text-[#7A7670]">
              This is to certify that
            </p>
            <div className="inline-block relative">
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-[#0D1B3E] tracking-tight font-serif px-6 py-1">
                {certificate.candidateName}
              </h2>
              <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#C8A261] to-transparent mt-1" />
            </div>
            <p className="text-xs sm:text-sm text-[#4A4740] max-w-2xl mx-auto pt-2 leading-relaxed">
              has completed a timed, rigorous, proctored evaluation and demonstrated verified technical competence in
            </p>
          </div>

          {/* Assessment Title Banner */}
          <div>
            <div className="inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-white border-2 border-[#1B3A6B]/20 shadow-xs">
              <Award className="h-5 w-5 text-[#C8A261]" />
              <span className="text-base sm:text-lg font-extrabold text-[#0D1B3E]">
                {certificate.skillName}
              </span>
            </div>
          </div>

          {/* Performance Audit Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto pt-2">
            <div className="p-3 bg-white rounded-xl border border-[#E5E3DC] shadow-2xs">
              <span className="text-[10px] font-bold text-[#7A7670] uppercase tracking-wider block">
                Verified Score
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#1A7A4A] mt-0.5 block">
                {certificate.score}%
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-[#E5E3DC] shadow-2xs">
              <span className="text-[10px] font-bold text-[#7A7670] uppercase tracking-wider block">
                Official Grade
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#0D1B3E] mt-0.5 block">
                {certificate.grade}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-[#E5E3DC] shadow-2xs">
              <span className="text-[10px] font-bold text-[#7A7670] uppercase tracking-wider block">
                Issue Date
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#1A1915] mt-1.5 block">
                {certificate.issuedDateFormatted}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-[#E5E3DC] shadow-2xs">
              <span className="text-[10px] font-bold text-[#7A7670] uppercase tracking-wider block">
                Evaluation Mode
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#1B3A6B] mt-1.5 block">
                Proctored MCQ
              </span>
            </div>
          </div>

          {/* Verification QR Code & Authorization Signatures Section */}
          <div className="pt-6 sm:pt-8 border-t border-[#0D1B3E]/15 grid grid-cols-1 sm:grid-cols-12 gap-6 items-end text-left">
            {/* Left: Tamper-Evident QR Code Verification Block */}
            <div className="sm:col-span-5 flex items-center gap-4 bg-white p-3 rounded-xl border border-[#E5E3DC] shadow-2xs">
              {certificate.qrCodeDataUrl ? (
                <img
                  src={certificate.qrCodeDataUrl}
                  alt="Certificate Verification QR Code"
                  className="h-20 w-20 sm:h-22 sm:w-22 rounded border border-[#E5E3DC] shrink-0"
                />
              ) : (
                <div className="h-20 w-20 bg-gray-100 rounded border border-gray-200 flex items-center justify-center shrink-0 text-gray-400">
                  <QrCode className="h-10 w-10" />
                </div>
              )}
              <div className="space-y-1 text-xs">
                <span className="font-extrabold text-[#0D1B3E] block leading-tight">
                  Public Ledger Audit
                </span>
                <p className="text-[11px] text-[#7A7670] leading-tight">
                  Scan QR to verify authentic cryptographic status on WEYVORA Registry.
                </p>
                <span className="font-mono text-[10px] text-[#1B3A6B] font-bold block truncate max-w-[170px]">
                  {certificate.certificateId}
                </span>
              </div>
            </div>

            {/* Right: Authoritative Signatures */}
            <div className="sm:col-span-7 flex flex-wrap items-end justify-end gap-6 sm:gap-10">
              {/* Primary Signature: Krishna Pandey, Founder, KrissDevHub Technologies / WEYVORA */}
              <div className="text-center min-w-[180px] max-w-[220px]">
                <div className="h-12 flex items-center justify-center">
                  {primarySig.imageUrl ? (
                    <img
                      src={primarySig.imageUrl}
                      alt={primarySig.name}
                      className="max-h-12 w-auto object-contain"
                    />
                  ) : (
                    /* Elegant authoritative typographic signature line */
                    <span
                      className="font-serif italic text-base sm:text-lg text-[#0D1B3E] font-bold tracking-wide"
                      style={{ fontFamily: "Georgia, serif" }}
                    >
                      {primarySig.name}
                    </span>
                  )}
                </div>
                <div className="w-full border-t border-[#0D1B3E]/40 mt-1 pt-1.5">
                  <span className="text-xs font-extrabold text-[#0D1B3E] block">
                    {primarySig.name}
                  </span>
                  <span className="text-[10px] text-[#7A7670] font-medium block leading-tight">
                    {primarySig.title}
                  </span>
                </div>
              </div>

              {/* Secondary Signature: Rendered ONLY if configured */}
              {secondarySig && (
                <div className="text-center min-w-[180px] max-w-[220px]">
                  <div className="h-12 flex items-center justify-center">
                    {secondarySig.imageUrl ? (
                      <img
                        src={secondarySig.imageUrl}
                        alt={secondarySig.name}
                        className="max-h-12 w-auto object-contain"
                      />
                    ) : (
                      <span className="font-serif italic text-base text-[#0D1B3E] font-bold">
                        {secondarySig.name}
                      </span>
                    )}
                  </div>
                  <div className="w-full border-t border-[#0D1B3E]/40 mt-1 pt-1.5">
                    <span className="text-xs font-extrabold text-[#0D1B3E] block">
                      {secondarySig.name}
                    </span>
                    <span className="text-[10px] text-[#7A7670] font-medium block leading-tight">
                      {secondarySig.title}
                    </span>
                  </div>
                </div>
              )}

              {/* Evaluator Signature: Rendered ONLY if configured */}
              {evaluatorSig && (
                <div className="text-center min-w-[180px] max-w-[220px]">
                  <div className="h-12 flex items-center justify-center">
                    {evaluatorSig.imageUrl ? (
                      <img
                        src={evaluatorSig.imageUrl}
                        alt={evaluatorSig.name}
                        className="max-h-12 w-auto object-contain"
                      />
                    ) : (
                      <span className="font-serif italic text-base text-[#0D1B3E] font-bold">
                        {evaluatorSig.name}
                      </span>
                    )}
                  </div>
                  <div className="w-full border-t border-[#0D1B3E]/40 mt-1 pt-1.5">
                    <span className="text-xs font-extrabold text-[#0D1B3E] block">
                      {evaluatorSig.name}
                    </span>
                    <span className="text-[10px] text-[#7A7670] font-medium block leading-tight">
                      {evaluatorSig.title}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Controls Bar (Hidden in Print) */}
      <div className="space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="bg-[#0D1B3E] hover:bg-[#152e55] text-white font-bold"
            >
              <Download className="h-4 w-4 mr-1.5" />
              {isGeneratingPdf ? "Downloading PDF..." : "Download Official PDF"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrint}
              className="font-semibold"
            >
              <Printer className="h-4 w-4 mr-1.5" /> Print Certificate
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="text-xs font-semibold"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 mr-1 text-[#1A7A4A]" /> Copied URL
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 mr-1" /> Copy Verification URL
                </>
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSharePanel(!showSharePanel)}
              className="text-xs font-semibold text-[#0A66C2] border-[#0A66C2]/30 hover:bg-[#0A66C2]/5"
            >
              <Share2 className="h-3.5 w-3.5 mr-1.5" /> LinkedIn Sharing Details
            </Button>

            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                certificate.verificationUrl
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#0A66C2] hover:bg-[#084e96] transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" /> Share on LinkedIn
            </a>
          </div>
        </div>

        {/* LinkedIn Professional Sharing Preview & Copy Box */}
        {showSharePanel && (
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E3DC] shadow-sm space-y-3.5 transition-all">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E3DC]">
              <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded bg-[#0A66C2] text-white flex items-center justify-center font-bold text-xs">
                  in
                </div>
                <h4 className="text-xs font-bold text-[#1A1915] uppercase tracking-wider">
                  LinkedIn Post Text &amp; Profile Credential
                </h4>
              </div>
              <span className="text-[10px] text-[#7A7670] font-medium">
                Public Domain Preview Ready
              </span>
            </div>

            <div className="p-3 bg-[#FAF9F5] rounded-xl border border-[#E5E3DC] text-xs text-[#4A4740] font-sans leading-relaxed whitespace-pre-line select-all">
              {shareText}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button
                variant="primary"
                size="sm"
                onClick={handleCopyShareText}
                className="bg-[#0A66C2] hover:bg-[#084e96] text-white font-bold text-xs"
              >
                {copiedShareText ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5" /> Copied Achievement Text!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Post Text
                  </>
                )}
              </Button>

              <div className="flex items-center gap-2">
                <a
                  href={linkedInAddCertUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-[#0D1B3E] bg-[#EEF2F8] hover:bg-[#dbe4f3] border border-[#C5D2E8] transition-colors"
                >
                  <Award className="h-3.5 w-3.5 text-[#1B3A6B]" /> Add to LinkedIn Licenses &amp; Certifications
                </a>

                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    certificate.verificationUrl
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#0A66C2] hover:bg-[#084e96] transition-colors"
                >
                  Open LinkedIn Share Dialog <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Print Stylesheet */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #weyvora-official-certificate,
          #weyvora-official-certificate * {
            visibility: visible !important;
          }
          #weyvora-official-certificate {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            max-width: 100% !important;
            margin: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: #ffffff !important;
            padding: 24px !important;
          }
          @page {
            size: landscape;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
}

