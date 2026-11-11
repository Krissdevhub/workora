"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw, Home } from "lucide-react";

export default function ClientProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Client profile page error:", error);
  }, [error]);

  return (
    <div className="max-w-2xl mx-auto py-16 px-4 text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
        <AlertCircle className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold text-gray-900">
          Unable to Load Company Profile
        </h2>
        <p className="text-sm text-gray-500 max-w-md mx-auto">
          We encountered an issue retrieving your company profile record. You can try reloading or return to the workspace.
        </p>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#1B3A6B] hover:bg-[#152e55] transition-colors shadow-xs"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reload to Try Again</span>
        </button>

        <Link
          href="/dashboard/client"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors shadow-xs"
        >
          <Home className="w-4 h-4 text-gray-500" />
          <span>Client Overview</span>
        </Link>
      </div>
    </div>
  );
}

