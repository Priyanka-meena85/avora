export const categories = [
  { value: "", label: "Any Category" },
  { value: "domestic", label: "Domestic" },
  { value: "international", label: "International" },
  { value: "luxury", label: "Luxury Holidays" },
  { value: "honeymoon", label: "Honeymoon" },
  { value: "family", label: "Family" },
  { value: "adventure", label: "Adventure" },
  { value: "group", label: "Group Tours" },
] as const;

export const budgets = [
  { value: "", label: "Any Budget" },
  { value: "0-100000", label: "Under ₹1,00,000" },
  { value: "100000-200000", label: "₹1,00,000 – ₹2,00,000" },
  { value: "200000-999999999", label: "₹2,00,000+" },
] as const;

export const durations = [
  { value: "", label: "Any Duration" },
  { value: "0-5", label: "Up to 5 days" },
  { value: "6-9", label: "6–9 days" },
  { value: "10-999", label: "10+ days" },
] as const;
