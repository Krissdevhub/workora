"use client";

import * as React from "react";
import Link from "next/link";
import { forgotPassword } from "@/app/actions/auth";
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    try {
      const res = await forgotPassword(formData);
      if (res?.error) {
        setErrorMessage(res.error);
        toast.error(res.error);
      } else {
        setSubmitted(true);
        toast.success("Recovery link dispatched to your inbox.");
      }
    } catch {
      setErrorMessage("Could not submit request. Please try again later.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-gray-900">
          Reset your password
        </h1>
        <p className="text-xs text-gray-500">
          Enter your registered email to receive recovery instructions
        </p>
      </div>

      {submitted ? (
        <div className="p-6 rounded-xl bg-green-50 border border-green-200 text-center space-y-3">
          <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto" />
          <h2 className="text-sm font-bold text-green-800">Password Reset Email Sent</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            If an account is associated with that email, a password reset link has been dispatched. Please check your inbox and spam folder.
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex items-center justify-center py-2 px-4 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Return to Login
            </Link>
          </div>
        </div>
      ) : (
        <>
          {errorMessage && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="email">
                Account email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: "#1B3A6B" }}
            >
              {loading ? "Sending link..." : "Send Password Reset Link"}
            </button>
          </form>
        </>
      )}

      <div className="pt-4 border-t border-gray-100 text-center">
        <Link
          href="/login"
          className="text-xs font-medium text-blue-600 hover:text-blue-800 inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
}
