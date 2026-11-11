import * as React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Workora Examination Session",
  description: "Secure, distraction-free skill assessment environment.",
};

export default function ExamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1A1915] flex flex-col antialiased selection:bg-[#1B3A6B] selection:text-white">
      {/* Standalone examination container - strictly isolated from dashboard layout */}
      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}

