"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/app/actions/auth";
import { Eye, EyeOff, Lock, Mail, User, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function SignUpPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const submitLockRef = React.useRef(false);
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLockRef.current || loading) return;
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const fullNameVal = String(formData.get("full_name") || "").trim();
    const emailVal = String(formData.get("email") || "").trim();

    if (fullNameVal.length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!emailVal || !emailVal.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!hasMinLength || !hasUppercase || !hasNumber) {
      setErrorMessage("Password must be at least 8 characters and include 1 uppercase letter and 1 number.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Password and confirmation do not match.");
      return;
    }

    submitLockRef.current = true;
    setLoading(true);
    try {
      const res = await signUp(formData);
      if (res?.error) {
        setErrorMessage(res.error);
        toast.error(res.error);
      } else {
        toast.success("Account created! Choose your role to continue.");
        window.location.href = "/onboarding";
      }
    } catch {
      setErrorMessage("Could not complete registration. Please check your network connection.");
      toast.error("Registration failed");
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-gray-900">
          Create your account
        </h1>
        <p className="text-xs text-gray-500">
          Early access is free. Our team helps match your project, and you pay freelancers directly outside WEYVORA.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="full_name">
            Full name
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              id="full_name"
              name="full_name"
              type="text"
              required
              placeholder="e.g. Alex Morgan"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="email">
            Work or primary email
          </label>
          <div className="relative">
            <Mail className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@domain.com"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full pl-9 pr-9 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password Requirements Indicator */}
          <div className="pt-2 grid grid-cols-3 gap-2 text-[11px]">
            <span className={hasMinLength ? "text-green-600 font-medium" : "text-gray-400"}>
              ✓ 8+ chars
            </span>
            <span className={hasUppercase ? "text-green-600 font-medium" : "text-gray-400"}>
              ✓ 1 uppercase
            </span>
            <span className={hasNumber ? "text-green-600 font-medium" : "text-gray-400"}>
              ✓ 1 number
            </span>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="confirm_password">
            Confirm password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        {/* Terms Consent */}
        <div className="pt-1">
          <label className="flex items-start gap-2 cursor-pointer text-xs text-gray-600">
            <input
              type="checkbox"
              name="terms_accepted"
              required
              className="rounded border-gray-300 text-blue-600 mt-0.5 focus:ring-blue-500"
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="text-blue-600 hover:underline">
                Terms of Service
              </Link>
              ,{" "}
              <Link href="/privacy" target="_blank" className="text-blue-600 hover:underline">
                Privacy Policy
              </Link>
              , and{" "}
              <Link href="/guidelines" target="_blank" className="text-blue-600 hover:underline">
                Guidelines
              </Link>
              .
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: "#1B3A6B" }}
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </form>

      <div className="pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-blue-600 hover:text-blue-800 transition-colors"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
