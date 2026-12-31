"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  Search,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  User,
  ExternalLink,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { submitFreelancerReview } from "@/app/actions/client";

export interface ReviewItem {
  id: string;
  contract_id: string;
  rating: number;
  title: string;
  comment: string;
  created_at: string;
  contract?: {
    id: string;
    title: string;
    freelancer?: {
      full_name: string;
      avatar_url?: string;
      professional_headline?: string;
    };
  };
}

export interface PendingReviewContract {
  id: string;
  title: string;
  freelancer_id: string;
  completed_at?: string;
  freelancer?: {
    id: string;
    full_name: string;
    avatar_url?: string;
    professional_headline?: string;
  };
}

interface ClientReviewsViewProps {
  reviews: ReviewItem[];
  pendingContracts: PendingReviewContract[];
}

export default function ClientReviewsView({
  reviews,
  pendingContracts,
}: ClientReviewsViewProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  // Review Modal State
  const [selectedContract, setSelectedContract] =
    useState<PendingReviewContract | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const submitLockRef = React.useRef(false);

  const filteredReviews = reviews.filter((r) => {
    return (
      r.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.comment?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.contract?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.contract?.freelancer?.full_name
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase())
    );
  });

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isSubmitting) return;
    if (!selectedContract || !title.trim() || !comment.trim()) {
      setErrorMsg("Please enter a review headline and comment.");
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await submitFreelancerReview({
        contractId: selectedContract.id,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      setSuccessMsg("Review posted successfully! Your feedback is now public.");
      setSelectedContract(null);
      setTitle("");
      setComment("");
      setRating(5);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to submit review.");
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) /
          reviews.length
        ).toFixed(1)
      : "0.0";

  return (
    <div className="space-y-8">
      {/* Messages */}
      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Reviews Submitted
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-gray-900">
              {reviews.length}
            </span>
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Average Score Given
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-600">
              {avgRating} <span className="text-sm font-normal text-gray-400">/ 5.0</span>
            </span>
            <Sparkles className="w-5 h-5 text-amber-400" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Awaiting Your Review
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-blue-600">
              {pendingContracts.length}
            </span>
            {pendingContracts.length > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                Action Available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Pending Reviews Section */}
      {pendingContracts.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50/80 to-indigo-50/50 border border-blue-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-[#1B3A6B] fill-[#1B3A6B]" />
            <h3 className="text-base font-bold text-gray-900">
              Completed Engagements Awaiting Feedback
            </h3>
          </div>
          <p className="text-xs text-gray-600">
            Leaving verified reviews strengthens the WEYVORA network and helps top freelancers showcase their reputation.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {pendingContracts.map((pc) => (
              <div
                key={pc.id}
                className="bg-white rounded-xl border border-blue-100 p-4 shadow-sm flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-gray-900 line-clamp-1">
                    {pc.title}
                  </h4>
                  {pc.freelancer && (
                    <p className="text-xs text-gray-500">
                      Freelancer:{" "}
                      <span className="font-semibold text-gray-800">
                        {pc.freelancer.full_name}
                      </span>
                    </p>
                  )}
                </div>

                <button
                  onClick={() => {
                    setSelectedContract(pc);
                    setTitle("");
                    setComment("");
                    setRating(5);
                  }}
                  className="px-3.5 py-2 bg-[#1B3A6B] text-white rounded-lg text-xs font-semibold hover:bg-[#152e55] transition-colors whitespace-nowrap shadow-sm"
                >
                  Rate & Review
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Header for Submitted Reviews */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reviews by keyword, talent..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
          />
        </div>

        <p className="text-xs text-gray-500 font-medium">
          Showing {filteredReviews.length} submitted review{filteredReviews.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <Star className="w-8 h-8 fill-amber-500" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No reviews submitted yet
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            After you approve a contract&apos;s deliverables, you can rate your freelancer and submit a public review here.
          </p>
          <Link
            href="/dashboard/client/contracts"
            className="px-4 py-2 bg-[#1B3A6B] text-white rounded-lg text-sm font-medium hover:bg-[#152e55]"
          >
            View Contracts
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:border-gray-300 transition-all space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center font-bold text-[#1B3A6B] text-sm shrink-0">
                    {r.contract?.freelancer?.avatar_url ? (
                      <img
                        src={r.contract.freelancer.avatar_url}
                        alt={r.contract.freelancer.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      r.contract?.freelancer?.full_name?.charAt(0) || "F"
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">
                      {r.contract?.freelancer?.full_name || "Verified Talent"}
                    </h4>
                    <p className="text-xs text-gray-400">
                      {r.contract?.freelancer?.professional_headline || "Freelance Specialist"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < r.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div>
                <h5 className="text-base font-bold text-gray-900 mb-1">
                  "{r.title}"
                </h5>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                  {r.comment}
                </p>
              </div>

              {r.contract && (
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <p>
                    Contract:{" "}
                    <Link
                      href={`/dashboard/client/contracts/${r.contract.id}`}
                      className="text-[#1B3A6B] font-semibold hover:underline"
                    >
                      {r.contract.title}
                    </Link>
                  </p>
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-semibold border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Verified Public Review
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Review Freelancer Modal */}
      {selectedContract && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                Review & Rate Freelancer
              </h3>
              <button
                onClick={() => setSelectedContract(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase">
                Contract
              </p>
              <p className="text-sm font-bold text-gray-900">
                {selectedContract.title}
              </p>
              {selectedContract.freelancer && (
                <p className="text-xs text-gray-500 mt-0.5">
                  Freelancer: {selectedContract.freelancer.full_name}
                </p>
              )}
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-2">
                  Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-200"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm font-bold text-gray-700 ml-2">
                    {rating} of 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Outstanding delivery, high code quality"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Written Feedback
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share details on engineering quality, communication, and responsiveness..."
                  className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedContract(null)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#1B3A6B] text-white rounded-xl text-sm font-semibold hover:bg-[#152e55] transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Publishing..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

