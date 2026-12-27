"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
} from "lucide-react";
import {
  verifyClientBusinessStatus,
  verifyFreelancerIdentityStatus,
  applyAccountControlAction,
} from "@/app/actions/super-admin";

interface VerificationDecisionPanelProps {
  entityType: "client" | "freelancer";
  profileId: string;
  userId: string;
  displayName: string;
  verificationStatus: string;
  accountStatus: string;
  hasUploadedDocument: boolean;
}

export function VerificationDecisionPanel({
  entityType,
  profileId,
  userId,
  displayName,
  verificationStatus,
  accountStatus,
  hasUploadedDocument,
}: VerificationDecisionPanelProps) {
  const router = useRouter();
  const [modalAction, setModalAction] = useState<
    "approve" | "reject" | "suspend" | "reactivate" | null
  >(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusBanner, setStatusBanner] = useState("");

  const isVerified = verificationStatus === "verified";
  const isSuspendedOrBanned =
    accountStatus === "suspended" || accountStatus === "banned";

  const handleConfirm = async () => {
    if (!modalAction) return;
    if (!notes || notes.trim().length < 5) {
      setErrorMsg("Audit compliance requires notes of at least 5 characters.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setStatusBanner("");

    try {
      let emailDelivery: any = null;
      if (modalAction === "approve" || modalAction === "reject") {
        const decision = modalAction === "approve" ? "verified" : "rejected";
        const res =
          entityType === "client"
            ? await verifyClientBusinessStatus(profileId, decision, notes)
            : await verifyFreelancerIdentityStatus(profileId, decision, notes);
        emailDelivery = res?.emailDelivery;
        const emailNote = emailDelivery?.sent
          ? " Approval notification email sent."
          : emailDelivery?.skippedReason
          ? ` Email skipped (${emailDelivery.skippedReason}).`
          : "";
        setStatusBanner(
          `${entityType === "client" ? "Client" : "Freelancer"} verification marked ${decision.toUpperCase()}.${emailNote}`
        );
      } else {
        await applyAccountControlAction(userId, modalAction, notes);
        setStatusBanner(
          `Account ${modalAction === "suspend" ? "suspended" : "reactivated"} cleanly.`
        );
      }

      setModalAction(null);
      setNotes("");
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || "Action failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs">
          <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-white">
              Super Admin Verification & Account Decision
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {!hasUploadedDocument && !isVerified
                ? "Note: No verification document uploaded yet by this user. Review submitted onboarding details carefully before approving."
                : isVerified
                ? "This profile has been verified by Super Admin and is active in the marketplace."
                : "Review the onboarding details and attached document below, then Approve or Reject."}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {!isVerified && (
            <button
              type="button"
              onClick={() => {
                setModalAction("approve");
                setErrorMsg("");
                setNotes("");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve &amp; Activate
            </button>
          )}

          {verificationStatus !== "rejected" && !isVerified && (
            <button
              type="button"
              onClick={() => {
                setModalAction("reject");
                setErrorMsg("");
                setNotes("");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors cursor-pointer"
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </button>
          )}

          {isSuspendedOrBanned ? (
            <button
              type="button"
              onClick={() => {
                setModalAction("reactivate");
                setErrorMsg("");
                setNotes("");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Reactivate Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setModalAction("suspend");
                setErrorMsg("");
                setNotes("");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-medium transition-colors cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Suspend
            </button>
          )}
        </div>
      </div>

      {statusBanner && (
        <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {modalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-[#0A0E1A] border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">
              Confirm {modalAction === "approve" ? "Approval & Activation" : modalAction === "reject" ? "Verification Rejection" : modalAction === "suspend" ? "Account Suspension" : "Account Reactivation"}
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Target: {displayName}
            </p>

            {modalAction === "approve" && !hasUploadedDocument && (
              <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-800/70 text-[11px] text-amber-300 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  This account has no verification document file on record. Confirm you have verified their profile details manually.
                </span>
              </div>
            )}

            <div className="space-y-2 text-xs">
              <label className="block text-slate-400">
                Mandatory Audit Note (min 5 characters):
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Document reviewed / details verified..."
                className="w-full p-2.5 bg-[#070B14] border border-slate-800 rounded-lg text-white font-mono focus:outline-none focus:border-blue-500 placeholder-slate-600"
              />
              {errorMsg && <p className="text-rose-400">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setModalAction(null)}
                disabled={submitting}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold text-white ${
                  modalAction === "approve" || modalAction === "reactivate"
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : "bg-rose-600 hover:bg-rose-500"
                }`}
              >
                {submitting ? "Processing..." : "Confirm Action"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
