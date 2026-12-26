"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

export function PendingReviewActions() {
  const router = useRouter();
  const [checking, setChecking] = React.useState(false);

  const handleCheckStatus = () => {
    setChecking(true);
    router.refresh();
    window.location.reload();
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
      <Button
        type="button"
        variant="primary"
        size="md"
        onClick={handleCheckStatus}
        loading={checking}
        className="w-full sm:w-auto cursor-pointer"
      >
        <RefreshCw className="h-4 w-4 mr-2" />
        Check Approval Status
      </Button>

      <form action={signOut} className="w-full sm:w-auto">
        <Button
          type="submit"
          variant="secondary"
          size="md"
          className="w-full sm:w-auto cursor-pointer"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </Button>
      </form>
    </div>
  );
}
