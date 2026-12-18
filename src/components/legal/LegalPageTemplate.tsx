import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import { ShieldCheck, type LucideIcon } from "lucide-react";
import { ReactNode } from "react";
import { images } from "@/lib/demo-data";

export default function LegalPageTemplate({
  title,
  description,
  icon: Icon = ShieldCheck,
  updated = "December 2026",
  children,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} description={description} image={images.planeWing} />
      <section className="bg-ivory py-16 md:py-24">
        <Container className="max-w-3xl">
          <Reveal>
            <div className="rounded-2xl border border-charcoal/10 bg-white p-8 shadow-sm md:p-12">
              <div className="mb-8 flex items-center justify-between gap-4 border-b border-charcoal/10 pb-6">
                <div className="flex items-center gap-3 text-forest">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest/5">
                    <Icon size={18} strokeWidth={1.75} />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-[0.15em] text-charcoal/50">
                    Last updated {updated}
                  </span>
                </div>
              </div>
              <div className="mb-10 rounded-sm border border-gold/30 bg-gold/10 p-4 text-sm text-charcoal/75">
                Placeholder text for development only. This is not legal advice — have qualified
                counsel review and finalize this policy before launch.
              </div>
              <div
                className="prose-legal flex flex-col gap-6 text-sm leading-relaxed text-charcoal/75
                  [&>h2]:mt-4 [&>h2]:border-l-2 [&>h2]:border-gold [&>h2]:pl-4"
              >
                {children}
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
