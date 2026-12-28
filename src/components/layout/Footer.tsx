import Link from "next/link";
import { Shield, Award, Globe, ExternalLink } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export function Footer() {
  const year = new Date().getFullYear();

  const columns = [
    {
      title: "For Clients",
      links: [
        { label: "Post a Project", href: "/onboarding?intent=client" },
        { label: "Browse Freelancers", href: "/freelancers" },
        { label: "How Hiring Works", href: "/how-it-works" },
        { label: "Pricing & Fees", href: "/pricing" },
      ],
    },
    {
      title: "For Freelancers",
      links: [
        { label: "Find Work", href: "/dashboard/freelancer/projects" },
        { label: "Skill Assessments", href: "/assessments" },
        { label: "Verify Certificate", href: "/verify/certificate/CERT-V491A" },
        { label: "How It Works", href: "/how-it-works" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About WEYVORA", href: "/about" },
        { label: "Categories", href: "/categories" },
        { label: "Contact Us", href: "/contact" },
        { label: "Help Center", href: "/help" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Terms of Service", href: "/terms" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Cookie Policy", href: "/cookies" },
        { label: "Community Guidelines", href: "/guidelines" },
      ],
    },
  ];

  return (
    <footer className="bg-gray-50 border-t border-gray-200">
      {/* Trust bar */}
      <div className="border-b border-gray-200 bg-white py-4">
        <div className="container-weyvora flex flex-wrap items-center justify-center gap-8 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-green-600" />
            <span>Secure Payments</span>
          </div>
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-blue-600" />
            <span>Proctored Skill Assessments</span>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-gray-500" />
            <span>Global Marketplace</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-800">5% flat fee</span>
            <span>— never 20%</span>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="container-weyvora py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          {/* Brand with official logo image & KrissDevHub branding */}
          <div className="col-span-2 md:col-span-1">
            <Logo size="md" className="mb-3" />
            <p className="text-xs text-gray-500 leading-relaxed max-w-[220px]">
              The verified global freelance marketplace for engineering and design.
            </p>

            {/* KrissDevHub Technologies Product Badge */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <a
                href="https://www.krissdevhub.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 hover:text-blue-700 transition-colors group"
              >
                <span>A product of</span>
                <span className="font-semibold text-gray-800 group-hover:text-blue-700 underline underline-offset-2">
                  KrissDevHub Technologies
                </span>
                <ExternalLink className="h-2.5 w-2.5 opacity-60 group-hover:opacity-100" />
              </a>
            </div>
          </div>

          {/* Columns */}
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">
                {col.title}
              </h3>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-200 bg-white">
        <div className="container-weyvora flex flex-col sm:flex-row items-center justify-between gap-4 py-5">
          <p className="text-xs text-gray-500">
            © {year} WEYVORA Inc. A product of{" "}
            <a
              href="https://www.krissdevhub.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gray-800 hover:text-blue-700 transition-colors"
            >
              KrissDevHub Technologies
            </a>
            . All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-xs text-gray-400">
            <Link href="/privacy" className="hover:text-gray-600 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-gray-600 transition-colors">
              Terms
            </Link>
            <Link href="/cookies" className="hover:text-gray-600 transition-colors">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
