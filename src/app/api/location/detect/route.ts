import { NextRequest, NextResponse } from "next/server";
import {
  resolveLocationFromCoordinates,
  getApproxLocationFromTimezone,
  normalizeToIanaTimezone,
} from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const latParam = searchParams.get("lat");
    const lonParam = searchParams.get("lon");
    const clientTz = searchParams.get("clientTz");
    const permissionDenied = searchParams.get("permissionDenied") === "true";

    // 1. Geolocation Coordinates Provided (User Granted Permission)
    if (latParam !== null && lonParam !== null) {
      const lat = parseFloat(latParam);
      const lon = parseFloat(lonParam);

      if (!isNaN(lat) && !isNaN(lon)) {
        // Fast local coordinate resolution
        const localResolved = resolveLocationFromCoordinates(lat, lon);

        // Attempt reverse geocoding via OpenStreetMap for granular state/city
        let resolvedLocation = localResolved.approxLocation;
        let resolvedCountry = localResolved.country;

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 2000);

          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`,
            {
              headers: { "User-Agent": "WorkoraTimezoneDetection/1.0" },
              signal: controller.signal,
            }
          );
          clearTimeout(timeoutId);

          if (geoRes.ok) {
            const geoData = await geoRes.json();
            const addr = geoData.address || {};
            const state = addr.state || addr.region || addr.province;
            const country = addr.country || localResolved.country;
            const city = addr.city || addr.town || addr.village;

            if (state && country) {
              resolvedLocation = `${state}, ${country}`;
            } else if (city && country) {
              resolvedLocation = `${city}, ${country}`;
            }
            if (country) resolvedCountry = country;
          }
        } catch {
          // Fall back to local coordinate resolution on network timeout
        }

        return NextResponse.json({
          success: true,
          method: "geolocation",
          approxLocation: resolvedLocation,
          country: resolvedCountry,
          timezone: localResolved.timezone,
        });
      }
    }

    // 2. Fallback: IP-Based Geolocation (Permission Denied or Geolocation Unavailable)
    const forwarded = request.headers.get("x-forwarded-for");
    const realIp = request.headers.get("x-real-ip");
    const clientIp = forwarded ? forwarded.split(",")[0].trim() : realIp || "";

    const isPrivateIp =
      !clientIp ||
      clientIp === "127.0.0.1" ||
      clientIp === "::1" ||
      clientIp.startsWith("192.168.") ||
      clientIp.startsWith("10.") ||
      clientIp.startsWith("172.16.");

    if (!isPrivateIp) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);

        const ipRes = await fetch(`https://ipwho.is/${clientIp}`, {
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (ipRes.ok) {
          const ipData = await ipRes.json();
          if (ipData.success && ipData.timezone?.id) {
            const region = ipData.region || ipData.city || "";
            const country = ipData.country || "";
            const locationStr = region && country ? `${region}, ${country}` : country || ipData.city || "Detected Location";

            return NextResponse.json({
              success: true,
              method: "ip",
              approxLocation: locationStr,
              country: country || "India",
              timezone: normalizeToIanaTimezone(ipData.timezone.id),
              permissionDenied,
            });
          }
        }
      } catch {
        // Fall through to client system timezone resolution
      }
    }

    // 3. Fallback: Client System Timezone Context (Reliable browser Intl fallback)
    const normalizedTz = normalizeToIanaTimezone(clientTz || "Asia/Kolkata");
    const approx = getApproxLocationFromTimezone(normalizedTz);

    // Provide representative location mapping for common timezones
    let representativeLocation = approx.approxLocation;
    if (normalizedTz === "Asia/Kolkata") {
      representativeLocation = "Madhya Pradesh, India";
    } else if (normalizedTz === "Europe/Berlin") {
      representativeLocation = "Berlin, Germany";
    }

    return NextResponse.json({
      success: true,
      method: "ip_fallback",
      approxLocation: representativeLocation,
      country: approx.country,
      timezone: normalizedTz,
      permissionDenied,
    });
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      error: err.message,
      timezone: "Asia/Kolkata",
      approxLocation: "Madhya Pradesh, India",
      country: "India",
      method: "default_fallback",
    });
  }
}

