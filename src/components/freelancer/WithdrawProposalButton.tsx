"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { withdrawProposal } from "@/app/actions/projects";

interface WithdrawProposalButtonProps {
  proposalId: string;
  projectTitle: string;
}

export function WithdrawProposalButton({
  proposalId,
  projectTitle,
}: WithdrawProposalButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleConfirm() {
    setIsSubmitting(true);
    try {
      const res = await withdrawProposal(proposalId);
      if (res.error) {
        toast.error(res.error);
        setIsSubmitting(false);
        return;
      }
      toast.success("Proposal withdrawn successfully.");
      setIsOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to withdraw proposal.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
      >
        <Undo2 className="h-3.5 w-3.5 mr-1" /> Withdraw
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2 text-red-600">
                <AlertCircle className="h-5 w-5" />
                <h3 className="text-base font-bold text-gray-900">
                  Withdraw Proposal?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                disabled={isSubmitting}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Are you sure you want to withdraw your proposal for{" "}
              <span className="font-semibold text-gray-900">
                &ldquo;{projectTitle}&rdquo;
              </span>
              ?
            </p>

            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
              <p className="font-semibold">Notice:</p>
              <p>
                Once withdrawn, the client will no longer be able to review, shortlist, or award a contract to this bid. You can always submit a new proposal while the project remains published.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleConfirm}
                disabled={isSubmitting}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Withdrawing...
                  </>
                ) : (
                  "Confirm Withdrawal"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

