// PLACEHOLDER BRAND CONFIG — replace with real brand name, domain and logo
// once assets are provided. Every reference to brand name/domain in the app
// should import from here, never be hardcoded in a component.
export const siteConfig = {
  name: "Brandname Travel",
  shortName: "Brandname",
  tagline: "Discover the World, Beautifully.",
  domain: "example.com",
  description:
    "Handpicked luxury tours, honeymoon escapes and private journeys across India and the world. Curated itineraries, premium stays, seamless booking.",
  supportEmail: "hello@example.com",
  supportPhone: "+91 00000 00000",
  socials: {
    instagram: "#",
    facebook: "#",
    youtube: "#",
    pinterest: "#",
  },
} as const;

export const currencies = [
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham" },
  { code: "SGD", symbol: "S$", label: "Singapore Dollar" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar" },
  { code: "CAD", symbol: "C$", label: "Canadian Dollar" },
] as const;

export type CurrencyCode = (typeof currencies)[number]["code"];

export const mainNav = [
  { label: "Destinations", href: "/destinations" },
  { label: "India Tours", href: "/india-tours" },
  { label: "International Tours", href: "/international-tours" },
  { label: "Luxury Holidays", href: "/luxury-holidays" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;
