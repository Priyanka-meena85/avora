import { Compass } from "lucide-react";
import { ReactNode } from "react";
import Reveal from "@/components/motion/Reveal";
import { images } from "@/lib/demo-data";
import AuthSlideshow from "@/components/auth/AuthSlideshow";

const SLIDES = [
  { src: images.santorini, alt: "Whitewashed cliffs above the Aegean Sea", caption: "Santorini, Greece" },
  { src: images.switzerland, alt: "Alpine peaks above a glacial lake", caption: "Switzerland" },
  { src: images.bali, alt: "Rice terraces in Bali", caption: "Bali, Indonesia" },
  { src: images.maldives, alt: "Overwater villas on a turquoise lagoon", caption: "The Maldives" },
  { src: images.kyoto, alt: "A temple street in Kyoto", caption: "Kyoto, Japan" },
  { src: images.rajasthan, alt: "A palace in Rajasthan", caption: "Rajasthan, India" },
];

const STATS = [
  { value: "15,000+", label: "Travellers served" },
  { value: "40+", label: "Countries curated" },
  { value: "4.9/5", label: "Average rating" },
];

export default function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="grid min-h-[calc(100vh-5rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest lg:block">
        <AuthSlideshow slides={SLIDES} />
        <Compass
          strokeWidth={0.4}
          className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 text-white/[0.08]"
        />
        <div className="relative z-10 flex h-full flex-col justify-end gap-10 p-12 xl:p-16">
          <blockquote className="max-w-sm font-display text-2xl font-medium leading-snug text-white xl:text-3xl">
            &ldquo;Every detail considered, every moment effortless.&rdquo;
          </blockquote>
          <div className="flex gap-8 border-t border-white/15 pt-8">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <div className="font-display text-xl font-medium text-gold-light">{stat.value}</div>
                <div className="mt-1 text-xs text-white/70">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center bg-ivory px-6 py-20 sm:px-12">
        <Reveal className="w-full max-w-md">
          <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold-deep">
            Avora
          </span>
          <h1 className="mt-3 font-display text-3xl font-medium text-forest">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-charcoal/70">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-charcoal/70">{footer}</div>}
        </Reveal>
      </div>
    </section>
  );
}
