"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { selectRole } from "@/app/actions/auth";
import { Briefcase, UserCheck, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialIntent = searchParams?.get("intent");

  const [selectedRole, setSelectedRole] = React.useState<"client" | "freelancer" | null>(
    initialIntent === "client" ? "client" : initialIntent === "freelancer" ? "freelancer" : null
  );
  const [loading, setLoading] = React.useState(false);
  const submitLockRef = React.useRef(false);

  async function handleContinue() {
    if (submitLockRef.current || loading) return;
    if (!selectedRole) {
      toast.error("Please choose a primary role to continue");
      return;
    }

    submitLockRef.current = true;
    setLoading(true);
    try {
      const res = await selectRole(selectedRole);
      if (res?.error) {
        toast.error(res.error);
        window.location.href = `/onboarding/${selectedRole}`;
      } else {
        toast.success(`Role selected: ${selectedRole === "client" ? "Client" : "Freelancer"}`);
        window.location.href = `/onboarding/${selectedRole}`;
      }
    } catch {
      window.location.href = `/onboarding/${selectedRole}`;
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl mx-auto w-full space-y-8">
        {/* Brand */}
        <div className="text-center space-y-2">
          <div
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white font-black text-base shadow-xs mb-1"
            style={{
              background: "linear-gradient(135deg, #0D1B3E 0%, #1B3A6B 45%, #2563EB 100%)",
            }}
          >
            W
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            How do you plan to use WEYVORA?
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto">
            Select your primary objective to customize your onboarding setup.
          </p>
        </div>

        {/* Role Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Option A: Client */}
          <div
            id="role-card-client"
            onClick={() => setSelectedRole("client")}
            className={`p-6 rounded-xl cursor-pointer transition-all border-2 flex flex-col justify-between ${
              selectedRole === "client"
                ? "border-blue-600 bg-blue-50/20 shadow-xs"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-lg ${selectedRole === "client" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"}`}>
                  <Briefcase className="h-5 w-5" />
                </div>
                {selectedRole === "client" && (
                  <CheckCircle2 className="h-5 w-5 text-blue-600" />
                )}
              </div>
              <h2 className="text-base font-bold text-gray-900 mb-1">
                I want to hire talent
              </h2>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Post projects for free, get team-assisted matching with vetted freelancers, and pay directly outside WEYVORA.
              </p>
            </div>
            <div className="pt-3 border-t border-gray-100 text-[11px] font-semibold text-blue-700">
              Client & Enterprise Profile
            </div>
          </div>

          {/* Option B: Freelancer */}
          <div
            onClick={() => setSelectedRole("freelancer")}
            className={`p-6 rounded-xl cursor-pointer transition-all border-2 flex flex-col justify-between ${
              selectedRole === "freelancer"
                ? "border-green-600 bg-green-50/20 shadow-xs"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-lg ${selectedRole === "freelancer" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                  <UserCheck className="h-5 w-5" />
                </div>
                {selectedRole === "freelancer" && (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                )}
              </div>
              <h2 className="text-base font-bold text-gray-900 mb-1">
                I want to freelance
              </h2>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Complete skill tests, share verified scores, submit free early-access proposals, and settle directly with clients.
              </p>
            </div>
            <div className="pt-3 border-t border-gray-100 text-[11px] font-semibold text-green-700">
              Freelancer Pro Profile
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="flex flex-col items-center gap-3">
          <button
            id="continue-setup-btn"
            type="button"
            className="w-full sm:w-auto px-8 py-2.5 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: "#1B3A6B" }}
            onClick={handleContinue}
            disabled={!selectedRole || loading}
          >
            {loading ? "Configuring..." : "Continue to Setup"}
          </button>

          <p className="text-[11px] text-gray-400">
            Marketplace features unlock upon completing your onboarding wizard.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingRoleSelectionPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-xs text-gray-400">Loading role setup...</div>}>
      <OnboardingContent />
    </React.Suspense>
  );
}
