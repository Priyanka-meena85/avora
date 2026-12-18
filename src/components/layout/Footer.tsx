import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import NewsletterForm from "./NewsletterForm";
import Container from "@/components/ui/Container";

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Domestic Tours", href: "/domestic-tours" },
      { label: "International Tours", href: "/international-tours" },
      { label: "Luxury Holidays", href: "/luxury-holidays" },
      { label: "Honeymoon Packages", href: "/honeymoon-packages" },
      { label: "Family Holidays", href: "/family-holidays" },
      { label: "Adventure Tours", href: "/adventure-tours" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Travel Journal", href: "/travel-journal" },
      { label: "Custom Trip Planner", href: "/custom-trip-planner" },
      { label: "Contact Us", href: "/contact" },
      { label: "FAQs", href: "/faqs" },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms & Conditions", href: "/terms-and-conditions" },
      { label: "Cancellation & Refunds", href: "/cancellation-and-refund-policy" },
      { label: "Cookie Policy", href: "/cookie-policy" },
    ],
  },
];

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-forest text-white">
      <Container className="py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-5">
            <div className="relative h-24 w-56 -ml-2">
              <Image
                src="/logo-full.png"
                alt={`${siteConfig.shortName} — ${siteConfig.tagline}`}
                fill
                sizes="224px"
                className="object-contain object-left"
              />
            </div>
            <p className="max-w-xs text-sm text-white/70 leading-relaxed">
              {siteConfig.description}
            </p>
            <div>
              <p className="mb-3 text-sm text-white/80">Join our travel journal &amp; offers</p>
              <NewsletterForm />
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-5 text-[13px] font-semibold uppercase tracking-[0.15em] text-gold">
                {col.title}
              </h3>
              <ul className="flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-white/75 hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-white/15 pt-8 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {siteConfig.name}. All rights reserved.
          </p>
          <p>{siteConfig.supportEmail} &middot; {siteConfig.supportPhone}</p>
        </div>
      </Container>
    </footer>
  );
}
