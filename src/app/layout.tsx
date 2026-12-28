import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { InactivityGuard } from "@/components/auth/InactivityGuard";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://weyvora.com"
  ),
  title: {
    default: "WEYVORA — Work. Prove. Grow.",
    template: "%s | WEYVORA",
  },
  description:
    "WEYVORA is the global freelance marketplace for verified professionals. Find top talent, prove your skills, and grow your career with certified assessments. Only 5% platform fee.",
  keywords: [
    "freelance marketplace",
    "hire freelancers",
    "skill assessments",
    "verified talent",
    "remote work",
    "freelancer platform",
    "KrissDevHub Technologies",
  ],
  authors: [
    { name: "KrissDevHub Technologies", url: "https://www.krissdevhub.dev/" },
  ],
  creator: "KrissDevHub Technologies",
  publisher: "KrissDevHub Technologies",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://weyvora.com",
    siteName: "WEYVORA",
    title: "WEYVORA — Work. Prove. Grow.",
    description:
      "The global freelance marketplace for verified professionals. Hire top talent or showcase your verified skills. Just 5% platform fee.",
  },
  twitter: {
    card: "summary_large_image",
    title: "WEYVORA — Work. Prove. Grow.",
    description:
      "The global freelance marketplace for verified professionals.",
    creator: "@weyvora",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1B3A6B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-white text-gray-900 font-sans">
        <InactivityGuard />
        {children}
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            style: {
              fontSize: "14px",
            },
          }}
        />
      </body>
    </html>
  );
}
