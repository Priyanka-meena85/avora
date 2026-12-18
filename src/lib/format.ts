// Formats the package base price (stored in INR) for display.
// This is presentational only — real multi-currency conversion must happen
// server-side against stored exchange-rate snapshots (see master brief,
// Section 10), not by converting in the browser.
export function formatInrFrom(amountInr: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amountInr);
}
