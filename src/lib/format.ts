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

// "Switzerland, Switzerland" happens whenever a destination's name and
// country are the same (island nations, single-country regions). Collapse
// to one when they match.
export function formatLocation(name: string, country: string): string {
  return name === country ? name : `${name}, ${country}`;
}

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["zero", "ten", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function leadingNumberWord(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)];
  return "";
}

// "A 8-day journey" should read "An 8-day journey" — pick the article by how
// the number is actually spoken (eight, eighteen, eighty-… start with a vowel
// sound; one does not, despite the spelling).
export function articleFor(n: number): "A" | "An" {
  const word = leadingNumberWord(Math.abs(Math.trunc(n)));
  if (!word || word === "one") return "A";
  return /^[aeiou]/i.test(word) ? "An" : "A";
}
