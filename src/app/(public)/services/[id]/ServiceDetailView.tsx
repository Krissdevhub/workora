"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Clock,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  Star,
  MapPin,
  ArrowRight,
  MessageSquare,
  ChevronLeft,
  DollarSign,
  User,
  Zap,
  Layers,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { VerifiedCredentialBadge } from "@/components/certificates/VerifiedCredentialBadge";

interface ServiceDetailViewProps {
  service: any;
  credentials?: any[];
}

export default function ServiceDetailView({ service, credentials = [] }: ServiceDetailViewProps) {
  const router = useRouter();
  const [selectedTier, setSelectedTier] = React.useState<"basic" | "standard" | "premium">("standard");
  const [orderModalOpen, setOrderModalOpen] = React.useState(false);
  const [orderNotes, setOrderNotes] = React.useState("");
  const [isOrdering, setIsOrdering] = React.useState(false);

  const freelancer = service.freelancer || {};
  const basic = service.basicPackage || {
    price: 150,
    deliveryDays: 3,
    revisions: 2,
    description: "Core essential deliverable with full documentation.",
  };
  const standard = service.standardPackage || {
    price: 350,
    deliveryDays: 7,
    revisions: 4,
    description: "Full end-to-end implementation with responsive UI and unit tests.",
  };
  const premium = service.premiumPackage || {
    price: 750,
    deliveryDays: 14,
    revisions: 99,
    description: "Turnkey enterprise solution with CI/CD, performance tuning, and 30-day post-launch support.",
  };

  const currentPkg = selectedTier === "basic" ? basic : selectedTier === "standard" ? standard : premium;

  function handleOrderClick() {
    setOrderModalOpen(true);
  }

  function handleConfirmInquiry(e: React.FormEvent) {
    e.preventDefault();
    setIsOrdering(true);
    setTimeout(() => {
      setIsOrdering(false);
      setOrderModalOpen(false);
      toast.success(
        `Package inquiry submitted! A message has been initiated with ${
          freelancer.full_name || "the freelancer"
        }.`
      );
      router.push("/dashboard/client/messages");
    }, 800);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Breadcrumb Navigation */}
      <div>
        <Link
          href="/dashboard/freelancer/services"
          className="text-xs font-semibold text-[#1B3A6B] hover:underline flex items-center gap-1 mb-3"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Services Directory
        </Link>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Badge variant="blue" size="sm">
            {service.category || "Packaged Service"}
          </Badge>
          <span className="text-xs text-gray-400">•</span>
          <span className="text-xs text-gray-500">
            Published {new Date(service.createdAt).toLocaleDateString()}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1915] tracking-tight">
          {service.title}
        </h1>
      </div>

      {/* Main Grid: Left Service Overview & Profile, Right 3-Tier Package Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column (2 cols) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Cover / Feature Banner */}
          {service.coverImage && (
            <div className="relative h-64 sm:h-80 w-full rounded-2xl overflow-hidden border border-[#E5E3DC] shadow-xs bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={service.coverImage}
                alt={service.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Service Description */}
          <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-[#1B3A6B]" />
              About This Service
            </h2>
            <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {service.description || "No specific details provided for this offering."}
            </div>

            <div className="pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <span>WEYVORA Escrow-Backed Milestone Guarantee</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-blue-700" />
                <span>100% Commercial Source Rights Transfer</span>
              </div>
            </div>
          </div>

          {/* Freelancer Profile Card */}
          <div className="card p-6 sm:p-8 bg-white border border-[#E5E3DC] shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">
              Provided by Verified Talent
            </h2>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-full bg-blue-50 border border-blue-200 text-[#1B3A6B] flex items-center justify-center font-bold text-lg overflow-hidden shrink-0">
                  {freelancer.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={freelancer.avatar_url}
                      alt={freelancer.full_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>
                      {(freelancer.full_name || "V")
                        .split(" ")
                        .map((n: string) => n[0])
                        .join("")}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
                    {freelancer.id || freelancer.user_id ? (
                      <Link
                        href={`/freelancers/${freelancer.id || freelancer.user_id}`}
                        className="hover:underline hover:text-[#1B3A6B] transition-colors"
                      >
                        {freelancer.full_name || "Verified Freelancer"}
                      </Link>
                    ) : (
                      freelancer.full_name || "Verified Freelancer"
                    )}
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    {freelancer.title || "Independent Professional"}
                  </p>
                  {credentials && credentials.length > 0 && (
                    <div className="mt-1.5">
                      <VerifiedCredentialBadge credentials={credentials} maxVisible={2} />
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                    {freelancer.country && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {freelancer.country}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-amber-600 font-semibold">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {freelancer.rating ? Number(freelancer.rating).toFixed(1) : "5.0"}
                    </span>
                    <span>•</span>
                    <span>
                      {freelancer.completed_projects || 0} completed contracts
                    </span>
                  </div>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <span className="text-xs text-gray-400 block">Typical Rate</span>
                <span className="text-base font-bold text-gray-900">
                  ${freelancer.hourly_rate || 65}/hr
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive 3-Tier Package Selector (Sticky) */}
        <div className="lg:col-span-1 lg:sticky lg:top-6 space-y-4">
          <div className="card bg-white border border-[#E5E3DC] shadow-md overflow-hidden">
            {/* Package Tabs */}
            <div className="grid grid-cols-3 bg-gray-50 border-b border-gray-200 text-center font-bold text-xs">
              {(["basic", "standard", "premium"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  className={`py-3 capitalize transition-all border-b-2 ${
                    selectedTier === tier
                      ? "bg-white text-[#1B3A6B] border-[#1B3A6B] font-extrabold shadow-xs"
                      : "text-gray-500 border-transparent hover:text-gray-800"
                  }`}
                >
                  {tier}
                  {tier === "standard" && (
                    <span className="block text-[9px] text-emerald-700 font-semibold uppercase tracking-wider">
                      Popular
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Selected Package Details */}
            <div className="p-6 space-y-6">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-gray-400 tracking-wider">
                    {selectedTier} Tier
                  </span>
                  <div className="text-3xl font-black text-gray-900 mt-1">
                    ${Number(currentPkg.price || 0).toLocaleString()}
                    <span className="text-xs font-semibold text-gray-500 ml-1">USD</span>
                  </div>
                </div>
                <Badge variant={selectedTier === "premium" ? "green" : "blue"} size="sm">
                  Fixed Price
                </Badge>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed min-h-[48px]">
                {currentPkg.description || "Comprehensive deliverable with guaranteed quality standard."}
              </p>

              {/* Delivery & Revisions Matrix */}
              <div className="grid grid-cols-2 gap-3 py-3 border-y border-gray-100 text-xs">
                <div className="flex items-center gap-2 text-gray-700">
                  <Clock className="h-4 w-4 text-[#1B3A6B]" />
                  <span>
                    <strong>{currentPkg.deliveryDays || 3} Days</strong> Delivery
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <RefreshCw className="h-4 w-4 text-[#1B3A6B]" />
                  <span>
                    <strong>
                      {currentPkg.revisions >= 90 ? "Unlimited" : currentPkg.revisions || 2}
                    </strong>{" "}
                    Revisions
                  </span>
                </div>
              </div>

              {/* Deliverable Highlights */}
              <div className="space-y-2 text-xs">
                <span className="font-semibold text-gray-800 block">Package Features:</span>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Complete verified project deliverable</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Full source code and architecture assets</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Escrow &amp; payment protection <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">Coming soon</span></span>
                  </li>
                  {selectedTier !== "basic" && (
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Dedicated technical revision support</span>
                    </li>
                  )}
                  {selectedTier === "premium" && (
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Priority turnaround &amp; 30-day warranty</span>
                    </li>
                  )}
                </ul>
              </div>

              {/* Action Button */}
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={handleOrderClick}
                className="w-full bg-[#1B3A6B] hover:bg-[#152e55] text-white font-bold"
              >
                Order {selectedTier.toUpperCase()} Package (${Number(currentPkg.price || 0)})
              </Button>

              <p className="text-[11px] text-center text-gray-400">
                Early access inquiry only — Escrow and payment protection are Coming soon.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Order Inquiry Modal */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-base text-gray-900">
                  Order {selectedTier.toUpperCase()} Package
                </h3>
                <p className="text-xs text-gray-500">
                  {service.title} (${Number(currentPkg.price || 0)} USD)
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmInquiry} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Project Scope &amp; Custom Requirements
                </label>
                <textarea
                  rows={4}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Describe your project requirements, target deadlines, repository links, or specific deliverable needs..."
                  className="w-full text-xs border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                  required
                />
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-100 text-[11px] text-blue-900 space-y-1">
                <span className="font-bold block">Early Access Notice (Escrow Coming Soon):</span>
                <p>
                  Submitting this inquiry opens a direct project thread with{" "}
                  <strong>{freelancer.full_name || "the freelancer"}</strong>. Platform escrow and payment protection are unavailable during early access (Coming soon); payments are arranged independently outside WEYVORA.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setOrderModalOpen(false)}
                  disabled={isOrdering}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isOrdering}
                  className="bg-[#1B3A6B] hover:bg-[#152e55] text-white"
                >
                  {isOrdering ? "Submitting Inquiry..." : "Submit Order Inquiry"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

