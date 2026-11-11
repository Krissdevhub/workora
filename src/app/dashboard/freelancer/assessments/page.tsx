import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Award,
  Clock,
  CheckCircle2,
  Lock,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  ExternalLink,
  BookOpen,
  Maximize2,
  ShieldAlert,
} from "lucide-react";
import { getAvailableAssessments } from "@/app/actions/assessments";

export const metadata = {
  title: "Skill Assessment Center | Workora Freelancer",
};

export default async function FreelancerAssessmentsPage() {
  const availableTests = await getAvailableAssessments();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1915]">
            Skill Assessment Center
          </h1>
          <p className="text-xs sm:text-sm text-[#7A7670] mt-1 max-w-2xl">
            Demonstrate verified competence through Workora AI skill evaluations. Choose between self-paced practice or take a proctored assessment to earn an official verified certificate for your profile.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/freelancer/profile">
            <Button variant="outline" size="sm" className="text-xs font-semibold">
              <Award className="h-3.5 w-3.5 mr-1 text-[#C8A261]" /> View My Certificates &amp; History
            </Button>
          </Link>
          <Badge variant="green" size="md">
            <ShieldCheck className="h-4 w-4 mr-1" />
            Integrity Guaranteed
          </Badge>
        </div>
      </div>

      {/* Mode Guidance Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-5 bg-white border border-[#E5E3DC] shadow-xs flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-[#F0F5FD] text-[#1B3A6B] flex items-center justify-center shrink-0 border border-[#C5D2E8]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-[#1A1915] uppercase tracking-wider">
              Option 1: Practice Assessments
            </h3>
            <p className="text-xs text-[#7A7670] leading-relaxed">
              Unrestricted browser window, zero proctoring monitoring, and private feedback. Great for testing your technical knowledge anytime without stress or cooldowns.
            </p>
          </div>
        </div>

        <div className="card p-5 bg-[#FAF9F5] border border-[#1B3A6B]/30 shadow-xs flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-[#1B3A6B] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-[#1A1915] uppercase tracking-wider">
              Option 2: Proctored Verified Certificates
            </h3>
            <p className="text-xs text-[#7A7670] leading-relaxed">
              Mandatory fullscreen, focus tracking, and clipboard protection. Passing (≥70%) with cleared integrity issues a permanent, tamper-proof public credential on your profile.
            </p>
          </div>
        </div>
      </div>

      {/* Test Catalog */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {availableTests.map((test) => (
          <div
            key={test.id}
            className="card p-6 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B] transition-colors shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <Badge variant="blue" size="sm">{test.category}</Badge>
                {test.status === "Completed" ? (
                  <Badge variant="green" size="sm">
                    {test.lastScore}% Score • Verified Pro
                  </Badge>
                ) : (
                  <span className="text-xs font-semibold text-[#7A7670] bg-[#F8F7F4] px-2 py-0.5 rounded border border-[#E5E3DC]">
                    {test.difficulty}
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold text-[#1A1915] mb-2 leading-snug">
                {test.title}
              </h3>

              <div className="flex items-center gap-4 text-xs text-[#7A7670] mb-4 pb-3 border-b border-[#E5E3DC]">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {test.duration}
                </span>
                <span>•</span>
                <span>{test.questions} Questions</span>
                <span>•</span>
                <span>Pass: {test.passingScore}%</span>
              </div>

              <div className="flex items-center gap-2 mb-4 text-[11px] text-[#7A7670]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F8F7F4] border border-[#E5E3DC]">
                  <CheckCircle2 className="h-3 w-3 text-[#1A7A4A]" /> Practice Ready
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF9F5] border border-[#C5D2E8] text-[#1B3A6B] font-medium">
                  <ShieldCheck className="h-3 w-3 text-[#1B3A6B]" /> Certificate Eligible
                </span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              {test.hasActiveAttempt && test.activeAttemptId ? (
                <Link href={`/exam/${test.activeAttemptId}`} className="w-full">
                  <Button variant="primary" size="sm" className="w-full bg-[#1B3A6B] hover:bg-[#152e55]">
                    Resume Active Examination <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </Link>
              ) : test.status === "Completed" && test.certId ? (
                <>
                  <Link href={`/verify/certificate/${test.certId}`} className="text-xs font-semibold text-[#1B3A6B] flex items-center gap-1 hover:underline">
                    View Public Credential <ExternalLink className="h-3.5 w-3.5" />
                  </Link>

                  <Link href={`/dashboard/freelancer/assessments/${test.id}`}>
                    <Button variant="secondary" size="sm">
                      <RotateCcw className="h-3.5 w-3.5 mr-1" /> Retake Test
                    </Button>
                  </Link>
                </>
              ) : (
                <Link href={`/dashboard/freelancer/assessments/${test.id}`} className="w-full">
                  <Button variant="primary" size="sm" className="w-full">
                    Select Mode & Launch Assessment <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
