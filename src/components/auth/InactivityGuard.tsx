"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { signOut } from "@/app/actions/auth";
import { toast } from "sonner";

// 30 minutes = 1,800,000 milliseconds (avoids logging out users while drafting project scopes)
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

export function InactivityGuard() {
  const router = useRouter();
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);

  React.useEffect(() => {
    const supabase = createClient() as any;

    // Check current session
    supabase.auth.getSession().then(({ data: { session } }: any) => {
      setIsAuthenticated(!!session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    if (!isAuthenticated) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        toast.info("Session expired due to 3 minutes of inactivity. Logging out...", {
          duration: 5000,
        });
        try {
          await signOut();
        } catch {
          window.location.href = "/login?reason=inactivity";
        }
      }, INACTIVITY_TIMEOUT_MS);
    };

    // Start timer on mount
    resetTimer();

    // Listen to user activity across the DOM
    const activityEvents = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
      "wheel",
    ];

    const handleActivity = () => {
      resetTimer();
    };

    activityEvents.forEach((evt) =>
      window.addEventListener(evt, handleActivity, { passive: true })
    );

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      activityEvents.forEach((evt) =>
        window.removeEventListener(evt, handleActivity)
      );
    };
  }, [isAuthenticated, router]);

  return null;
}

