import { NextResponse } from "next/server";
import { currencies } from "@/config/site";

// Static fallback so the app degrades gracefully (slightly stale, but still a
// real conversion rather than a crash) if the live rate source is unreachable.
// Approximate rates vs. INR as of this build.
const FALLBACK_RATES: Record<string, number> = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0094,
  AED: 0.044,
  SGD: 0.016,
  AUD: 0.018,
  CAD: 0.016,
};

export const revalidate = 21600; // 6 hours

// AED is pegged to the US Dollar by the UAE central bank and isn't published
// by frankfurter.dev's ECB-sourced rates, so it's derived from the live USD
// rate using the peg instead of going stale on the static fallback.
const AED_PER_USD = 3.6725;

export async function GET() {
  const liveSymbols = currencies
    .map((c) => c.code)
    .filter((code) => code !== "INR" && code !== "AED");

  try {
    const res = await fetch(
      `https://api.frankfurter.dev/v1/latest?from=INR&to=${liveSymbols.join(",")}`,
      { next: { revalidate } },
    );

    if (!res.ok) throw new Error(`frankfurter.dev responded ${res.status}`);

    const data = (await res.json()) as { rates: Record<string, number> };
    const rates: Record<string, number> = { INR: 1, ...data.rates };
    if (rates.USD) rates.AED = rates.USD * AED_PER_USD;

    return NextResponse.json({ base: "INR", rates, source: "live", updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("[exchange-rates] live fetch failed, using fallback:", error);
    return NextResponse.json({
      base: "INR",
      rates: FALLBACK_RATES,
      source: "fallback",
      updatedAt: new Date().toISOString(),
    });
  }
}
