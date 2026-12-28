import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Logo size="lg" className="justify-center" />
      </div>

      {/* Auth Card Container */}
      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-xs">
          {children}
        </div>
      </div>

      {/* Footer Links */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center text-xs text-gray-500 mt-8">
        <div className="flex justify-center items-center gap-4">
          <Link href="/terms" className="hover:text-gray-900 transition-colors">Terms of Service</Link>
          <span className="text-gray-300">•</span>
          <Link href="/privacy" className="hover:text-gray-900 transition-colors">Privacy Policy</Link>
          <span className="text-gray-300">•</span>
          <Link href="/help" className="hover:text-gray-900 transition-colors">Help Center</Link>
        </div>
        <p className="mt-2 text-gray-400">© {new Date().getFullYear()} WEYVORA. Operated by Krishna Pandey, sole proprietor, KrissDevHub Technologies.</p>
      </div>
    </div>
  );
}
