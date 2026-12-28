import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ShieldCheck,
  Shield,
  Award,
  Star,
  MapPin,
  Clock,
  ExternalLink,
  Briefcase,
  GraduationCap,
  FolderGit2,
  Languages,
  CheckCircle2,
  ChevronLeft,
  QrCode,
  Share2,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { getFreelancerPublicCredentials } from "@/app/actions/assessments";
import { getAssessmentCredentialTitle } from "@/lib/certificates/credentialTitles";
import { isExcludedDemoFreelancer, isExcludedDemoReview } from "@/lib/marketplace/demoExclusions";
import { Button } from "@/components/ui/button";

interface PublicFreelancerProfileProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PublicFreelancerProfileProps): Promise<Metadata> {
  const { id } = await params;
  const adminClient = (await createAdminClient()) as any;

  const { data: profile } = await adminClient
    .from("freelancer_profiles")
    .select("full_name, professional_headline")
    .or(`id.eq.${id},user_id.eq.${id}`)
    .maybeSingle();

  if (!profile) {
    return {
      title: "Freelancer Profile",
    };
  }

  const name = profile.full_name || "Verified Freelancer";
  const headline = profile.professional_headline || "Independent Technical Specialist";

  return {
    title: `${name} — ${headline}`,
    description: `View skill credentials, portfolio, and background for ${name} on WEYVORA.`,
  };
}

export default async function PublicFreelancerProfilePage({
  params,
}: PublicFreelancerProfileProps) {
  const { id } = await params;
  const adminClient = (await createAdminClient()) as any;

  // Resolve profile by profile ID or user ID
  const { data: profile, error } = await adminClient
    .from("freelancer_profiles")
    .select(`
      id,
      user_id,
      full_name,
      avatar_url,
      professional_headline,
      bio,
      hourly_rate,
      preferred_currency,
      country,
      timezone,
      languages,
      identity_verification_status,
      skills,
      experiences,
      education,
      rating,
      review_count,
      total_projects_completed
    `)
    .or(`id.eq.${id},user_id.eq.${id}`)
    .maybeSingle();

  if (
    error ||
    !profile ||
    isExcludedDemoFreelancer({ profileId: profile.id, userId: profile.user_id })
  ) {
    notFound();
  }

  // Only expose real, active freelancer accounts publicly
  const { data: userRow } = await adminClient
    .from("users")
    .select("role, profile_status, is_active")
    .eq("id", profile.user_id)
    .maybeSingle();

  if (
    !userRow ||
    userRow.role !== "freelancer" ||
    userRow.profile_status !== "active" ||
    userRow.is_active === false
  ) {
    notFound();
  }

  // Authoritative genuine certificates and non-demo reviews from Supabase
  const [verifiedCertificates, reviewsRes] = await Promise.all([
    getFreelancerPublicCredentials(profile.user_id),
    adminClient
      .from("reviews")
      .select("id, rating, reviewer_id, reviewee_id")
      .eq("reviewee_id", profile.user_id)
      .eq("is_public", true),
  ]);

  const genuineReviews = (reviewsRes.data || []).filter(
    (r: any) =>
      !isExcludedDemoReview({
        reviewId: r.id,
        reviewerId: r.reviewer_id,
        revieweeId: r.reviewee_id,
      })
  );
  const reviewCount = genuineReviews.length;
  const computedRating =
    reviewCount > 0
      ? (
          genuineReviews.reduce((acc: number, r: any) => acc + Number(r.rating || 0), 0) /
          reviewCount
        ).toFixed(2)
      : null;

  const displayName = profile.full_name || "Verified Freelancer";
  const headline = profile.professional_headline || "Independent Specialist";
  const country = profile.country ? `${profile.country}` : "Global Remote";
  const timezone = profile.timezone ? ` • ${profile.timezone}` : "";
  const hourlyRate = profile.hourly_rate !== null ? Number(profile.hourly_rate) : null;
  const currency = profile.preferred_currency || "USD";
  const bio = profile.bio || "No background summary provided.";
  const skills: string[] = Array.isArray(profile.skills) ? profile.skills : [];
  const experiences = Array.isArray(profile.experiences) ? profile.experiences : [];
  const education = Array.isArray(profile.education) ? profile.education : [];
  const languages: string[] = Array.isArray(profile.languages) ? profile.languages : [];
  const isVerified = profile.identity_verification_status === "verified";

  const initials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("") || "FL";

  return (
    <div className="bg-[#F8F7F4] min-h-screen py-8 sm:py-12">
      <div className="container-weyvora max-w-4xl space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/freelancers"
            className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Freelancers Directory
          </Link>
          <span className="text-[11px] font-semibold text-[#7A7670]">
            WEYVORA Freelancer Profile
          </span>
        </div>

        {/* Profile Header Card */}
        <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-[#E5E3DC]">
            <div className="flex items-start gap-5">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="h-20 w-20 rounded-full object-cover border-2 border-[#1B3A6B] shrink-0"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-[#EEF2F8] border-2 border-[#1B3A6B] flex items-center justify-center text-[#1B3A6B] font-bold text-2xl shrink-0">
                  {initials}
                </div>
              )}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-[#1A1915]">
                    {displayName}
                  </h1>
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F0F9F4] text-[#1A7A4A] border border-[#A7D9BC]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#1A7A4A]" /> Verified Pro
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                      <Shield className="h-3.5 w-3.5 text-gray-500" /> Self-Attested
                    </span>
                  )}
                </div>

                <p className="text-sm font-medium text-[#4A4740]">
                  {headline}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A7670] pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {country}{timezone}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-gray-900 font-semibold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {computedRating ? `${computedRating} (${reviewCount} ${reviewCount === 1 ? "review" : "reviews"})` : "No reviews yet"}
                  </span>
                  <span>•</span>
                  <span>{profile.total_projects_completed || 0} contracts completed</span>
                </div>
              </div>
            </div>

            <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-3">
              <div>
                <span className="text-3xl font-extrabold text-[#1A1915]">
                  {hourlyRate !== null ? `$${hourlyRate}` : "—"}
                </span>
                <span className="text-xs text-[#7A7670] uppercase font-semibold block">
                  {hourlyRate !== null ? `per hour (${currency})` : "Rate negotiable"}
                </span>
              </div>

              <Link href={`/dashboard/client/projects/new?freelancer=${profile.id}`}>
                <Button variant="primary" size="md" className="font-bold text-xs bg-[#1B3A6B]">
                  Hire or Invite to Project
                </Button>
              </Link>
            </div>
          </div>

          {/* About / Bio */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1915]">
              About / Professional Background
            </h2>
            <p className="text-xs sm:text-sm text-[#4A4740] leading-relaxed whitespace-pre-line">
              {bio}
            </p>
          </div>

          {/* Skills */}
          {skills.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E5E3DC]">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1915]">
                Technical Skills &amp; Proficiencies ({skills.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="text-xs py-1 px-3 bg-[#F8F7F4] text-[#1A1915] border border-[#E5E3DC] rounded-lg font-medium"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* DEDICATED VERIFIED CREDENTIALS SECTION (PUBLIC) */}
        {/* ------------------------------------------------------------- */}
        <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E5E3DC]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#F0F9F4] text-[#1A7A4A] border border-[#A7D9BC] flex items-center justify-center shrink-0">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#1A1915]">
                  Skill Test Credentials ({verifiedCertificates.length})
                </h2>
                <p className="text-xs text-[#7A7670]">
                  Standardized competency scores recorded in the WEYVORA Credential Registry.
                </p>
              </div>
            </div>
          </div>

          {verifiedCertificates.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#FAF9F5] border border-dashed border-[#C8C4BA] text-center space-y-2">
              <Award className="h-8 w-8 text-[#7A7670] mx-auto opacity-60" />
              <p className="text-xs text-[#7A7670]">
                This freelancer has not completed proctored certification assessments yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {verifiedCertificates.map((cert: any) => {
                const credentialTitle = getAssessmentCredentialTitle(cert.skillName);

                return (
                  <div
                    key={cert.certificateId}
                    className="p-5 rounded-xl bg-[#FAF9F5] border border-[#E5E3DC] hover:border-[#1B3A6B] transition-all shadow-2xs space-y-3.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#F0F9F4] text-[#1A7A4A] border border-[#A7D9BC]">
                          <CheckCircle2 className="h-3 w-3" /> Skill test passed
                        </span>
                        <span className="font-mono text-[10px] text-[#7A7670]">
                          {cert.certificateId}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-[#0D1B3E] leading-snug">
                          {credentialTitle}
                        </h3>
                        <p className="text-[11px] text-[#7A7670] mt-0.5">
                          Assessment: {cert.skillName}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[#7A7670] pt-1">
                        <span className="font-bold text-[#1A7A4A]">
                          Score: {cert.score}%
                        </span>
                        <span>•</span>
                        <span>Issued {cert.issuedDateFormatted}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#7A7670] flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#1A7A4A]" />
                        Skill test passed
                      </span>

                      <Link
                        href={`/verify/certificate/${cert.certificateId}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3A6B] hover:underline"
                      >
                        Verify Credential &amp; PDF <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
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
      </div>
    </div>
  );
}

