import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, Compass, Headset, Phone, Plane, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
import NewsletterForm from "./NewsletterForm";
import SocialIcons from "./SocialIcons";
import Container from "@/components/ui/Container";

const columns = [
  {
    title: "Explore",
    icon: Compass,
    links: [
      { label: "Domestic Tours", href: "/domestic-tours" },
      { label: "International Tours", href: "/international-tours" },
      { label: "Luxury Holidays", href: "/luxury-holidays" },
      { label: "Honeymoon Packages", href: "/honeymoon-packages" },
      { label: "Family Holidays", href: "/family-holidays" },
      { label: "Adventure Tours", href: "/adventure-tours" },
      { label: "Group Tours", href: "/group-tours" },
    ],
  },
  {
    title: "Company",
    icon: Briefcase,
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
    icon: ShieldCheck,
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
    <footer className="relative overflow-hidden bg-forest text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(198,163,107,0.1),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(217,232,224,0.06),transparent_55%)]" />
        <Compass
          strokeWidth={0.4}
          className="absolute -left-12 -top-16 h-72 w-72 text-white/[0.06] md:h-80 md:w-80"
        />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
      </div>

      <Container className="relative py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="flex flex-col gap-5 sm:col-span-2 lg:col-span-3">
            <div className="relative -ml-2 h-16 w-60">
              <Image
                src="/logo-full-gold.png"
                alt={`${siteConfig.shortName} — ${siteConfig.tagline}`}
                fill
                sizes="224px"
                className="object-contain object-left"
              />
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-white/70">
              {siteConfig.description}
            </p>
            <SocialIcons />
          </div>

          {columns.map((col) => (
            <div key={col.title} className="lg:col-span-2">
              <h3 className="mb-5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.15em] text-gold">
                <col.icon size={15} />
                {col.title}
              </h3>
              <ul className="flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-1.5 text-sm text-white/75 transition-colors hover:text-white"
                    >
                      {link.label}
                      <ArrowRight
                        size={13}
                        className="-translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-7 backdrop-blur-sm sm:col-span-2 lg:col-span-3">
            <Plane
              size={22}
              className="absolute right-6 top-6 -rotate-12 text-gold/50"
              strokeWidth={1.5}
            />
            <h3 className="font-display text-xl font-medium">Join Our Travel Club</h3>
            <p className="mt-2 text-sm text-white/70">
              Get exclusive travel deals, insider tips and more.
            </p>
            <div className="mt-5">
              <NewsletterForm variant="card" />
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-center gap-5 border-t border-white/15 pt-8 text-xs text-white/60 lg:flex-row lg:justify-between">
          <p>
            &copy; {year} {siteConfig.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.25em] text-gold/80">
            <span className="h-px w-8 bg-gold/40 sm:w-12" />
            <span>Dream &bull; Explore &bull; Discover</span>
            <span className="h-px w-8 bg-gold/40 sm:w-12" />
          </div>
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-2">
              <Headset size={14} />
              {siteConfig.supportEmail}
            </span>
            <span className="flex items-center gap-2">
              <Phone size={14} />
              {siteConfig.supportPhone}
            </span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
