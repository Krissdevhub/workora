"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  User,
  ShieldCheck,
  Shield,
  Award,
  Star,
  MapPin,
  Clock,
  ExternalLink,
  Share2,
  Edit3,
  Briefcase,
  GraduationCap,
  FolderGit2,
  Languages,
  Loader2,
  Lock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  FileText,
  AlertTriangle,
  QrCode,
  BookOpen,
  Eye,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { getFreelancerOnboardingData } from "@/app/actions/profile";
import {
  getFreelancerAssessmentHistory,
  type AssessmentHistoryItem,
  type VerifiedCertificateItem,
} from "@/app/actions/assessments";

export default function FreelancerProfilePage() {
  const [loading, setLoading] = React.useState(true);
  const [profile, setProfile] = React.useState<any>(null);
  const [history, setHistory] = React.useState<AssessmentHistoryItem[]>([]);
  const [certificates, setCertificates] = React.useState<VerifiedCertificateItem[]>([]);

  React.useEffect(() => {
    async function load() {
      try {
        const [profileData, assessmentData] = await Promise.all([
          getFreelancerOnboardingData(),
          getFreelancerAssessmentHistory(),
        ]);
        setProfile(profileData);
        if (assessmentData) {
          setHistory(assessmentData.history || []);
          setCertificates(assessmentData.verifiedCertificates || []);
        }
      } catch (err) {
        console.error("Failed to load freelancer profile & assessment history:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function handleCopyShareLink() {
    if (!profile) return;
    const shareUrl = `${window.location.origin}/freelancers?q=${encodeURIComponent(profile.fullName || "Freelancer")}`;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Public profile link copied to clipboard!");
  }

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#1B3A6B] mx-auto" />
          <p className="text-sm font-semibold text-gray-600">Loading your profile & credentials...</p>
        </div>
      </div>
    );
  }

  const displayName = profile?.fullName || "Freelancer Profile";
  const headline = profile?.headline || "Independent Specialist";
  const country = profile?.country ? `${profile.country}` : "Location not specified";
  const timezone = profile?.timezone ? ` • ${profile.timezone}` : "";
  const hourlyRate = profile?.hourlyRate ? Number(profile.hourlyRate) : null;
  const currency = profile?.preferredCurrency || "USD";
  const bio = profile?.bio || "No professional background summary provided yet.";
  const skills: string[] = profile?.skills || [];
  const experiences = profile?.experiences || [];
  const education = profile?.education || [];
  const portfolio = profile?.portfolio || [];
  const languages: string[] = profile?.languages || [];
  const completionScore = Number(profile?.completionScore ?? 0);
  const isVerified = profile?.identityVerificationStatus === "verified";
  const isVerificationPending = ["pending", "in_review", "submitted"].includes(
    profile?.identityVerificationStatus
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Strength Progress Card */}
      <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-[#1A1915] block">
              Profile Strength: {completionScore}% Completed
            </span>
            <p className="text-[11px] text-[#7A7670]">
              {completionScore >= 100
                ? "Your profile is 100% complete and highly optimized for enterprise discovery."
                : Array.isArray(profile?.missingFields) && profile.missingFields.length > 0
                ? `Boost your proposal ranking by completing: ${profile.missingFields.slice(0, 3).join(", ")}.`
                : "Complete all sections to achieve 100% profile strength."}
            </p>
          </div>
          <Link href="/dashboard/freelancer/profile/edit">
            <Button variant="secondary" size="sm">
              <Edit3 className="h-3.5 w-3.5 mr-1" /> Complete Profile
            </Button>
          </Link>
        </div>
        <Progress value={completionScore} className="h-2" />
      </div>

      {/* Profile Header Card */}
      <div className="card p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-[#E5E3DC]">
          <div className="flex items-start gap-5">
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={displayName}
                className="h-20 w-20 rounded-full object-cover border-2 border-[#1B3A6B] shrink-0"
              />
            ) : (
              <div className="h-20 w-20 rounded-full bg-[#EEF2F8] border-2 border-[#1B3A6B] flex items-center justify-center text-[#1B3A6B] font-bold text-2xl shrink-0">
                {displayName
                  .split(" ")
                  .map((n: string) => n[0])
                  .filter(Boolean)
                  .slice(0, 2)
                  .join("") || "FL"}
              </div>
            )}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-[#1A1915]">
                  {displayName}
                </h1>
                {isVerified ? (
                  <Badge variant="green" size="sm">
                    <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Verified Pro
                  </Badge>
                ) : isVerificationPending ? (
                  <Badge variant="amber" size="sm">
                    <Clock className="h-3.5 w-3.5 mr-1" /> Verification In Review
                  </Badge>
                ) : (
                  <Badge variant="outline" size="sm">
                    <Shield className="h-3.5 w-3.5 mr-1" /> Self-Attested
                  </Badge>
                )}
              </div>

              <p className="text-sm font-medium text-[#4A4740]">
                {headline}
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A7670] pt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {country}{timezone}
                </span>
                {languages.length > 0 && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Languages className="h-3.5 w-3.5" /> {languages.join(", ")}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-3">
            <div>
              <span className="text-3xl font-extrabold text-[#1A1915]">
                {hourlyRate !== null ? `$${hourlyRate}` : "—"}
              </span>
              <span className="text-xs text-[#7A7670] uppercase font-semibold block">
                {hourlyRate !== null ? `per hour (${currency})` : "Rate not specified"}
              </span>
            </div>

            <div className="flex gap-2">
              <Link href="/dashboard/freelancer/profile/edit">
                <Button variant="secondary" size="sm">
                  <Edit3 className="h-4 w-4 mr-1.5" /> Edit Profile
                </Button>
              </Link>
              <Button variant="secondary" size="sm" onClick={handleCopyShareLink}>
                <Share2 className="h-4 w-4 mr-1.5" /> Share
              </Button>
            </div>
          </div>
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1915]">
            About / Professional Background
          </h2>
          <p className="text-xs sm:text-sm text-[#4A4740] leading-relaxed whitespace-pre-line">
            {bio}
          </p>
        </div>

        {/* Skills */}
        <div className="space-y-2 pt-2 border-t border-[#E5E3DC]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1915]">
            Proficiencies &amp; Skills ({skills.length})
          </h2>
          {skills.length === 0 ? (
            <p className="text-xs text-gray-500 italic">No skills listed yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="skill-tag text-xs py-1 px-3 bg-[#F8F7F4] text-[#1A1915] border-[#E5E3DC] rounded-lg"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 1. VERIFIED CREDENTIALS (PUBLIC SHOWCASE) */}
      {/* Only displays genuine Verified Certificates */}
      {/* ------------------------------------------------------------- */}
      <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E3DC]">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#C8A261]" />
              <h2 className="text-base sm:text-lg font-bold text-[#1A1915]">
                Verified Credentials &amp; Certifications ({certificates.length})
              </h2>
            </div>
            <p className="text-xs text-[#7A7670] mt-0.5">
              Publicly verifiable badges issued under the Workora Proctored Examination Standard.
            </p>
          </div>

          <Link href="/dashboard/freelancer/assessments">
            <Button variant="secondary" size="sm" className="font-semibold text-xs shrink-0">
              <Award className="h-3.5 w-3.5 mr-1 text-[#1B3A6B]" /> Take Proctored Exam
            </Button>
          </Link>
        </div>

        {certificates.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#FAF9F5] border border-dashed border-[#C8C4BA] text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#F0F5FD] border border-[#C5D2E8] flex items-center justify-center text-[#1B3A6B]">
              <Award className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#1A1915]">
                No Verified Certificates Earned Yet
              </h3>
              <p className="text-xs text-[#7A7670] max-w-md mx-auto leading-relaxed">
                Take an official proctored assessment and achieve a score of 70% or higher with zero integrity violations to earn a permanent, tamper-proof credential on your profile.
              </p>
            </div>
            <div className="pt-2">
              <Link href="/dashboard/freelancer/assessments">
                <Button variant="primary" size="sm" className="font-bold text-xs bg-[#1B3A6B]">
                  Browse Proctored Assessments
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="p-5 rounded-xl bg-[#FAF9F5] border border-[#E5E3DC] hover:border-[#1B3A6B] transition-all shadow-2xs space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#F0F9F4] text-[#1A7A4A] border border-[#A7D9BC]">
                      <CheckCircle2 className="h-3 w-3" /> {cert.grade}
                    </span>
                    <span className="font-mono text-[10px] text-[#7A7670]">
                      {cert.certificateId}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-[#0D1B3E] leading-snug">
                    {cert.skillName}
                  </h3>

                  <div className="flex items-center gap-3 text-xs text-[#7A7670]">
                    <span className="font-bold text-[#1A7A4A]">
                      {cert.score}% Score
                    </span>
                    <span>•</span>
                    <span>Issued {cert.issuedDateFormatted}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#7A7670] flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#1A7A4A]" />
                    Ledger Verified
                  </span>

                  <Link
                    href={`/verify/certificate/${cert.certificateId}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3A6B] hover:underline"
                  >
                    View Credential <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. ASSESSMENT HISTORY (STRICTLY PRIVATE TO FREELANCER) */}
      {/* Shows all Practice and Verified attempts, scores, and cooldowns */}
      {/* ------------------------------------------------------------- */}
      <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E3DC]">
          <div>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#7A7670]" />
              <h2 className="text-base sm:text-lg font-bold text-[#1A1915]">
                Assessment History &amp; Retake Records
              </h2>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A7670] bg-[#F8F7F4] border border-[#E5E3DC] px-2 py-0.5 rounded">
                Private to You
              </span>
            </div>
            <p className="text-xs text-[#7A7670] mt-0.5">
              Practice scores and test attempts are strictly confidential and never displayed on public client searches.
            </p>
          </div>

          <span className="text-xs font-semibold text-[#1B3A6B]">
            {history.length} Attempt{history.length === 1 ? "" : "s"} Recorded
          </span>
        </div>

        {history.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#FAF9F5] border border-dashed border-[#C8C4BA] text-center space-y-2">
            <FileText className="h-8 w-8 text-[#7A7670] mx-auto opacity-70" />
            <h3 className="text-xs sm:text-sm font-bold text-[#1A1915]">
              No Assessment Attempts Recorded Yet
            </h3>
            <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
              Test your knowledge risk-free in Practice Mode or take a Proctored assessment to earn verified badges.
            </p>
            <div className="pt-2">
              <Link href="/dashboard/freelancer/assessments">
                <Button variant="secondary" size="sm" className="font-semibold text-xs">
                  Open Assessment Center
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((att) => (
              <div
                key={att.id}
                className="p-4 rounded-xl bg-white border border-[#E5E3DC] hover:border-[#1B3A6B]/50 transition-all shadow-2xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#1A1915]">
                      {att.assessmentTitle}
                    </span>
                    {att.mode === "certificate" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-[#F0F9F4] text-[#1A7A4A] border border-[#A7D9BC]">
                        <ShieldCheck className="h-3 w-3" /> Proctored Certificate
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-[#F0F5FD] text-[#1B3A6B] border border-[#C5D2E8]">
                        <BookOpen className="h-3 w-3" /> Practice Mode
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        att.passed ? "text-[#1A7A4A]" : "text-[#7A1A1A]"
                      }`}
                    >
                      {att.passed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Passed ({att.score}%)
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" /> Did Not Pass ({att.score}%)
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#7A7670] pt-1 border-t border-[#F0EFEA]">
                  <div>
                    <span className="text-[#A09D95] block">Date Evaluated</span>
                    <span className="font-medium text-[#1A1915]">{att.dateFormatted}</span>
                  </div>
                  <div>
                    <span className="text-[#A09D95] block">Duration</span>
                    <span className="font-medium text-[#1A1915]">{att.durationFormatted}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[#A09D95] block">Retake Status</span>
                    <span
                      className={`font-medium ${
                        att.retakeEligibility.isEligible
                          ? "text-[#1A7A4A]"
                          : "text-amber-800"
                      }`}
                    >
                      {att.retakeEligibility.message}
                    </span>
                  </div>
                </div>

                {att.certificateId && (
                  <div className="pt-2 border-t border-[#F0EFEA] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[#7A7670] font-mono">
                      Certificate ID: {att.certificateId}
                    </span>
                    <Link
                      href={`/verify/certificate/${att.certificateId}`}
                      target="_blank"
                      className="text-[#1B3A6B] font-bold hover:underline inline-flex items-center gap-1 text-[11px]"
                    >
                      View Generated Certificate <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Work Experience */}
      {experiences.length > 0 && (
        <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1915] flex items-center gap-1.5 pb-2 border-b border-[#E5E3DC]">
            <Briefcase className="h-4 w-4 text-[#1B3A6B]" /> Work Experience
          </h2>
          <div className="space-y-3">
            {experiences.map((exp: any, idx: number) => (
              <div key={idx} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1">
                <div className="flex justify-between font-bold text-gray-900">
                  <span>{exp.role}</span>
                  <span className="text-gray-500 font-normal">{exp.period}</span>
                </div>
                <p className="text-blue-900 font-medium">{exp.company}</p>
                {exp.description && <p className="text-gray-600 pt-0.5">{exp.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Education */}
      {education.length > 0 && (
        <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1915] flex items-center gap-1.5 pb-2 border-b border-[#E5E3DC]">
            <GraduationCap className="h-4 w-4 text-[#1B3A6B]" /> Education &amp; Qualifications
          </h2>
          <div className="space-y-3">
            {education.map((edu: any, idx: number) => (
              <div key={idx} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1">
                <div className="flex justify-between font-bold text-gray-900">
                  <span>{edu.degree}</span>
                  {edu.year && <span className="text-gray-500 font-normal">{edu.year}</span>}
                </div>
                <p className="text-gray-600">{edu.institution}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Portfolio Projects */}
      <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#E5E3DC]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1915] flex items-center gap-1.5">
            <FolderGit2 className="h-4 w-4 text-[#1B3A6B]" /> Portfolio Projects &amp; Case Studies
          </h2>
          <Link href="/dashboard/freelancer/profile/edit">
            <Button variant="outline" size="sm" className="text-xs font-semibold">
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Project
            </Button>
          </Link>
        </div>

        {portfolio.length > 0 ? (
          <div className="space-y-3">
            {portfolio.map((item: any, idx: number) => (
              <div key={idx} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1">
                <span className="font-bold text-gray-900 block">{item.title}</span>
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1B3A6B] underline inline-flex items-center gap-1 hover:text-blue-800"
                  >
                    {item.url} <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {item.description && <p className="text-gray-600 pt-0.5">{item.description}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-[#FAF9F5] border border-dashed border-[#C8C4BA] text-center space-y-2">
            <FolderGit2 className="h-8 w-8 text-[#7A7670] mx-auto opacity-70" />
            <h3 className="text-xs sm:text-sm font-bold text-[#1A1915]">
              No Portfolio Projects Showcased Yet
            </h3>
            <p className="text-xs text-[#7A7670] max-w-sm mx-auto">
              Add links and descriptions for your past engineering achievements, client deliverables, or GitHub open-source repositories.
            </p>
            <div className="pt-2">
              <Link href="/dashboard/freelancer/profile/edit">
                <Button size="sm" className="bg-[#1B3A6B] hover:bg-[#152e54] text-white font-semibold text-xs">
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Your First Project
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
