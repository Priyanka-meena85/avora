/** Fire a GA4 conversion/engagement event. Silently does nothing unless analytics is loaded (consent + GA id). */
export type AnalyticsEvent = "generate_lead" | "sign_up" | "newsletter_signup" | "begin_checkout" | "booking_created";

export function trackEvent(name: AnalyticsEvent, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { gtag?: (...a: unknown[]) => void; clarity?: (...a: unknown[]) => void };
  w.gtag?.("event", name, params);
  w.clarity?.("event", name);
}
