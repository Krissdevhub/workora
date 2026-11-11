import { NextResponse } from "next/server";
import { DEFAULT_EXCHANGE_RATES } from "@/lib/currency";

let cachedRates = { ...DEFAULT_EXCHANGE_RATES };
let lastFetchedAt = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export const dynamic = "force-dynamic";

export async function GET() {
  const now = Date.now();
  if (now - lastFetchedAt < CACHE_TTL_MS && lastFetchedAt > 0) {
    return NextResponse.json({
      success: true,
      rates: cachedRates,
      cached: true,
      lastUpdated: new Date(lastFetchedAt).toISOString(),
    });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.rates) {
        cachedRates = {
          ...DEFAULT_EXCHANGE_RATES,
          USD: 1.0,
          INR: Number(data.rates.INR) || DEFAULT_EXCHANGE_RATES.INR,
          EUR: Number(data.rates.EUR) || DEFAULT_EXCHANGE_RATES.EUR,
          GBP: Number(data.rates.GBP) || DEFAULT_EXCHANGE_RATES.GBP,
          CAD: Number(data.rates.CAD) || DEFAULT_EXCHANGE_RATES.CAD,
          AUD: Number(data.rates.AUD) || DEFAULT_EXCHANGE_RATES.AUD,
          SGD: Number(data.rates.SGD) || DEFAULT_EXCHANGE_RATES.SGD,
          AED: Number(data.rates.AED) || DEFAULT_EXCHANGE_RATES.AED,
          JPY: Number(data.rates.JPY) || DEFAULT_EXCHANGE_RATES.JPY,
        };
        lastFetchedAt = now;
      }
    }
  } catch {
    // Graceful fallback to DEFAULT_EXCHANGE_RATES on offline/sandbox/timeout
  }

  return NextResponse.json({
    success: true,
    rates: cachedRates,
    cached: false,
    lastUpdated: new Date(lastFetchedAt || now).toISOString(),
  });
}

