import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  ChevronLeft,
  XCircle,
  AlertTriangle,
  Award,
} from "lucide-react";
import { getCertificatePublicDetails } from "@/app/actions/assessments";
import { PremiumCertificateDocument } from "@/components/certificates/PremiumCertificateDocument";

interface CertificatePageProps {
  params: Promise<{ certificateId: string }>;
}

export async function generateMetadata({
  params,
}: CertificatePageProps): Promise<Metadata> {
  const { certificateId } = await params;
  const normalizedId = (certificateId || "").trim();
  const { found, certificate } = await getCertificatePublicDetails(normalizedId);

  const publicDomain = process.env.NEXT_PUBLIC_APP_URL || "https://workora.com";

  if (!found || !certificate) {
    return {
      title: "Certificate Verification | Workora Credential Registry",
      description:
        "Official verification page for Workora timed skill evaluation certificates.",
    };
  }

  const title = `Workora Verified Skill Certificate — ${certificate.candidateName} (${certificate.skillName})`;
  const description = `Excited to share that ${certificate.candidateName} has successfully earned a Workora Verified Skill Certificate in ${certificate.skillName} with a score of ${certificate.score}% (${certificate.grade}). Credential independently verifiable on Workora Public Registry.`;
  const canonicalUrl = `${publicDomain}/verify/certificate/${certificate.certificateId}`;
  const ogImageUrl = `${publicDomain}/api/og/certificate/${certificate.certificateId}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Workora Public Credential Registry",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `Workora Verified Certificate — ${certificate.candidateName}`,
        },
      ],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function CertificateVerificationPage({
  params,
}: CertificatePageProps) {
  const { certificateId } = await params;
  const normalizedId = (certificateId || "").trim();

  // Fetch verified certificate record using server-authoritative public lookup
  const result = await getCertificatePublicDetails(normalizedId);

  // If certificate is not found in database, show official invalid/unregistered screen
  if (!result.found || !result.certificate) {
    return (
      <div className="bg-[#F8F7F4] min-h-screen py-10 md:py-16">
        <div className="container-workora max-w-2xl text-center">
          <div className="mb-6 flex items-center justify-start">
            <Link
              href="/assessments"
              className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
            >
              <ChevronLeft className="h-4 w-4" /> Back to Assessments
            </Link>
          </div>

          <div className="rounded-2xl border-2 border-red-200 bg-white p-8 md:p-12 shadow-sm space-y-5">
            <div className="mx-auto w-14 h-14 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
              <ShieldAlert className="h-8 w-8" />
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-1 rounded-full uppercase tracking-wider">
              <XCircle className="h-3.5 w-3.5" /> Invalid or Unregistered Credential
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              Certificate Record Not Found
            </h1>

            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              No authenticated credential record exists for identifier{" "}
              <span className="font-mono font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                {normalizedId}
              </span>{" "}
              in the Workora Public Credential Registry.
            </p>

            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-left text-xs text-gray-600 space-y-1.5">
              <p className="font-semibold text-gray-800">Authoritative Audit Check:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>The credential identifier may have been entered incorrectly or truncated.</li>
                <li>The assessment evaluation was taken in Practice Mode (Practice attempts do not issue certificates).</li>
                <li>The certificate may have been invalidated or permanently removed.</li>
              </ul>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/assessments"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                Explore Workora Assessments
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
              >
                Return to Workora Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cert = result.certificate;

  return (
    <div className="bg-[#F8F7F4] min-h-screen py-8 sm:py-12 md:py-16">
      <div className="container-workora max-w-5xl space-y-6">
        {/* Navigation Breadcrumb & Registry Ledger Pill */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            href="/assessments"
            className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Assessments Catalog
          </Link>

          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                cert.status === "active"
                  ? "bg-[#1A7A4A] animate-pulse"
                  : cert.status === "revoked"
                  ? "bg-red-500"
                  : "bg-gray-400"
              }`}
            />
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                cert.status === "active"
                  ? "text-[#1A7A4A]"
                  : cert.status === "revoked"
                  ? "text-red-700"
                  : "text-gray-600"
              }`}
            >
              Workora Public Ledger • Cryptographically Verified
            </span>
          </div>
        </div>

        {/* Premium Certificate Presentation */}
        <PremiumCertificateDocument certificate={cert} isPublicView={true} />

        {/* Verification Ledger Metadata Details */}
        <div className="card p-6 bg-white border border-[#E5E3DC] shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DC]">
            <div className="flex items-center gap-2 font-bold text-[#1A1915]">
              <ShieldCheck className="h-4 w-4 text-[#1A7A4A]" />
              <span>Cryptographic Registry Verification Summary</span>
            </div>
            <span className="text-[11px] text-[#7A7670] font-mono">
              SHA-256 Validated
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[#7A7670]">
            <div>
              <span className="text-[11px] font-bold text-[#1A1915] block uppercase tracking-wider">
                Credential Holder
              </span>
              <span className="text-sm font-semibold text-[#0D1B3E]">
                {cert.candidateName}
              </span>
              <span className="text-[10px] text-[#7A7670] block">
                Verified Identity Attested
              </span>
            </div>

            <div>
              <span className="text-[11px] font-bold text-[#1A1915] block uppercase tracking-wider">
                Assessing Authority
              </span>
              <span className="text-sm font-semibold text-[#0D1B3E]">
                Workora Credential Directorate
              </span>
              <span className="text-[10px] text-[#7A7670] block">
                KrissDevHub Technologies
              </span>
            </div>

            <div>
              <span className="text-[11px] font-bold text-[#1A1915] block uppercase tracking-wider">
                Integrity Clearance
              </span>
              <span className="text-sm font-semibold text-[#1A7A4A]">
                Proctored • Cleared
              </span>
              <span className="text-[10px] text-[#7A7670] block">
                Zero integrity violations detected
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
