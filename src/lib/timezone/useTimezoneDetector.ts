"use client";

import * as React from "react";
import { normalizeToIanaTimezone } from "@/lib/timezone";

interface UseTimezoneDetectorProps {
  initialTimezone?: string | null;
  onDetect?: (timezone: string) => void;
  autoDetectIfEmpty?: boolean;
}

export function useTimezoneDetector({
  initialTimezone,
  onDetect,
  autoDetectIfEmpty = true,
}: UseTimezoneDetectorProps = {}) {
  const [detecting, setDetecting] = React.useState(false);
  const [detectedTimezone, setDetectedTimezone] = React.useState<string>("");
  const [detectedLocation, setDetectedLocation] = React.useState<string>("");
  const [detectionMethod, setDetectionMethod] = React.useState<"geolocation" | "ip" | "ip_fallback" | null>(null);
  const [permissionDenied, setPermissionDenied] = React.useState(false);
  const [hasUserModified, setHasUserModified] = React.useState(false);
  const onDetectRef = React.useRef(onDetect);
  const hasUserModifiedRef = React.useRef(false);
  const hasAutoDetectedRef = React.useRef(false);

  React.useEffect(() => {
    onDetectRef.current = onDetect;
  }, [onDetect]);

  // Preserve existing preference if user already has an explicit timezone
  const existingPreference = React.useMemo(() => {
    if (initialTimezone && typeof initialTimezone === "string" && initialTimezone.trim().length > 0) {
      return normalizeToIanaTimezone(initialTimezone);
    }
    return null;
  }, [initialTimezone]);

  const detectLocationAndTimezone = React.useCallback(
    async (force = false) => {
      // If user already has an explicitly saved preference and not forced, preserve it
      if (existingPreference && !force) {
        setDetectedTimezone(existingPreference);
        return;
      }

      setDetecting(true);
      setPermissionDenied(false);

      const clientTz =
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
          : "Asia/Kolkata";

      const fallbackToIp = async (denied: boolean) => {
        try {
          const res = await fetch(
            `/api/location/detect?clientTz=${encodeURIComponent(clientTz)}&permissionDenied=${denied}`
          );
          if (res.ok) {
            const data = await res.json();
            const resolvedTz = normalizeToIanaTimezone(data.timezone || clientTz);
            setDetectedTimezone(resolvedTz);
            setDetectedLocation(data.approxLocation || "Approximate Location");
            setDetectionMethod(data.method || "ip_fallback");
            if (!hasUserModifiedRef.current && onDetectRef.current) {
              onDetectRef.current(resolvedTz);
            }
          } else {
            // Absolute client-side fallback
            const fallbackTz = normalizeToIanaTimezone(clientTz);
            setDetectedTimezone(fallbackTz);
            setDetectedLocation("Detected Network Location");
            if (!hasUserModifiedRef.current && onDetectRef.current) onDetectRef.current(fallbackTz);
          }
        } catch {
          const fallbackTz = normalizeToIanaTimezone(clientTz);
          setDetectedTimezone(fallbackTz);
          if (!hasUserModifiedRef.current && onDetectRef.current) onDetectRef.current(fallbackTz);
        } finally {
          setDetecting(false);
        }
      };

      // 1. Try browser Geolocation if supported
      if (typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            try {
              const { latitude, longitude } = position.coords;
              const res = await fetch(
                `/api/location/detect?lat=${latitude}&lon=${longitude}&clientTz=${encodeURIComponent(clientTz)}`
              );
              if (res.ok) {
                const data = await res.json();
                const resolvedTz = normalizeToIanaTimezone(data.timezone || clientTz);
                setDetectedTimezone(resolvedTz);
                setDetectedLocation(data.approxLocation || "Approximate Location");
                setDetectionMethod("geolocation");
                if (!hasUserModifiedRef.current && onDetectRef.current) {
                  onDetectRef.current(resolvedTz);
                }
              } else {
                await fallbackToIp(false);
              }
            } catch {
              await fallbackToIp(false);
            } finally {
              setDetecting(false);
            }
          },
          async (error) => {
            // Permission denied or unavailable -> graceful fallback to IP-based detection
            if (error.code === 1) {
              setPermissionDenied(true);
            }
            await fallbackToIp(error.code === 1);
          },
          {
            timeout: 6000,
            maximumAge: 300000,
            enableHighAccuracy: false,
          }
        );
      } else {
        // Browser does not support geolocation -> IP fallback
        await fallbackToIp(false);
      }
    },
    [existingPreference]
  );

  React.useEffect(() => {
    if (autoDetectIfEmpty && !existingPreference) {
      if (!hasAutoDetectedRef.current) {
        hasAutoDetectedRef.current = true;
        detectLocationAndTimezone();
      }
    } else if (existingPreference) {
      setDetectedTimezone(existingPreference);
    }
  }, [autoDetectIfEmpty, existingPreference, detectLocationAndTimezone]);

  return {
    detecting,
    detectedTimezone,
    detectedLocation,
    detectionMethod,
    permissionDenied,
    hasExistingPreference: Boolean(existingPreference),
    hasUserModified,
    markUserModified: () => {
      hasUserModifiedRef.current = true;
      setHasUserModified(true);
    },
    reDetect: () => detectLocationAndTimezone(true),
  };
}

