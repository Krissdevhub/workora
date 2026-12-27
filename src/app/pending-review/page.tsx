import { redirect } from "next/navigation";
import { Clock, ShieldCheck, CheckCircle2, AlertTriangle, Mail } from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Logo } from "@/components/ui/Logo";
import { PendingReviewActions } from "./PendingReviewActions";

export const metadata = {
  title: "Thank You — Profile Under Review | Workora",
  description: "Your Workora profile has been submitted for Super Admin review and verification.",
};

export const dynamic = "force-dynamic";

export default async function PendingReviewPage() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/pending-review");
  }

  const { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed, profile_status, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!userProfile?.role) {
    redirect("/onboarding");
  }

  if (!userProfile.onboarding_completed && userProfile.role !== "admin") {
    redirect(userProfile.role === "client" ? "/onboarding/client" : "/onboarding/freelancer");
  }

  if (userProfile.role === "admin") {
    redirect("/super-admin");
  }

  // Once approved by Super Admin, automatically unlock dashboard
  if (userProfile.profile_status === "active" && userProfile.is_active !== false) {
    redirect(userProfile.role === "client" ? "/dashboard/client" : "/dashboard/freelancer");
  }

  const isClient = userProfile.role === "client";
  let displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Member";
  let verificationStatus = "pending";

  if (isClient) {
    const { data: cp } = await adminClient
      .from("client_profiles")
      .select("full_name, company_name, business_verification_status")
      .eq("user_id", user.id)
      .maybeSingle();
    if (cp) {
      displayName = cp.company_name || cp.full_name || displayName;
      verificationStatus = cp.business_verification_status || "pending";
    }
  } else {
    const { data: fp } = await adminClient
      .from("freelancer_profiles")
      .select("full_name, identity_verification_status")
      .eq("user_id", user.id)
      .maybeSingle();
    if (fp) {
      displayName = fp.full_name || displayName;
      verificationStatus = fp.identity_verification_status || "pending";
    }
  }

  const isRejected = verificationStatus === "rejected";
  const isSuspended =
    userProfile.profile_status === "suspended" ||
    userProfile.profile_status === "banned" ||
    userProfile.is_active === false;

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full mx-auto space-y-6">
        <div className="flex justify-center">
          <Logo size="md" />
        </div>

        <div className="bg-white border border-[#E5E3DC] rounded-2xl shadow-sm p-8 sm:p-10 text-center space-y-6">
          {/* Status Icon */}
          {isSuspended || isRejected ? (
            <div className="mx-auto w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
              <AlertTriangle className="h-8 w-8" />
            </div>
          ) : (
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#EEF2F8] border border-blue-200 flex items-center justify-center text-[#1B3A6B]">
              <Clock className="h-8 w-8" />
            </div>
          )}

          {/* Status Pill */}
          <div className="flex justify-center">
            {isSuspended ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                Account {userProfile.profile_status === "banned" ? "Banned" : "Suspended"}
              </span>
            ) : isRejected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                Verification Not Approved
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                Pending Super Admin Review
              </span>
            )}
          </div>

          {/* Main Heading & Message */}
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1915]">
              {isSuspended
                ? "Account Access Restricted"
                : isRejected
                ? "Profile Verification Requires Review"
                : "Thank You for Submitting Your Profile!"}
            </h1>
            <p className="text-sm text-[#4A4740] leading-relaxed max-w-md mx-auto">
              {isSuspended ? (
                "Your account is currently restricted and cannot access the Workora workspace. Please reach out to compliance@workora.com for assistance."
              ) : isRejected ? (
                "Our Super Admin compliance team was unable to approve your verification request at this time. Please contact compliance@workora.com for next steps."
              ) : (
                <>
                  Thank you, <strong className="text-[#1A1915]">{displayName}</strong>. Your onboarding details have been received and queued for Super Admin review. We will review your profile and connect with you shortly once your workspace is activated.
                </>
              )}
            </p>
          </div>

          {/* Submission Summary Box */}
          <div className="bg-[#F8F7F4] border border-[#E5E3DC] rounded-xl p-4 text-left text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#7A7670]">Account Role</span>
              <span className="font-semibold text-[#1A1915] capitalize">{userProfile.role}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A7670]">Registered Email</span>
              <span className="font-mono text-[#1A1915]">{user.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A7670]">Verification Stage</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#1B3A6B]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {isSuspended
                  ? "Restricted"
                  : isRejected
                  ? "Rejected"
                  : "Submitted to Super Admin Queue"}
              </span>
            </div>
          </div>

          {!isSuspended && !isRejected && (
            <div className="flex items-start gap-2.5 text-left p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-900">
              <Mail className="h-4 w-4 text-[#1B3A6B] shrink-0 mt-0.5" />
              <span>
                Marketplace access, project posting, and bidding remain locked until a Workora Super Administrator reviews and approves your profile. Once approved, we will notify you via email at <strong className="font-mono">{user.email}</strong>.
              </span>
            </div>
          )}

          <PendingReviewActions />
        </div>
      </div>
    </div>
  );
}
