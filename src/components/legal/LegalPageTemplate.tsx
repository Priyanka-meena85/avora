import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import { ReactNode } from "react";

export default function LegalPageTemplate({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} />
      <section className="bg-ivory py-16">
        <Container className="max-w-3xl">
          <div className="mb-10 rounded-sm border border-gold/30 bg-gold/10 p-4 text-sm text-charcoal/75">
            Placeholder text for development only. This is not legal advice — have qualified
            counsel review and finalize this policy before launch.
          </div>
          <div className="prose-legal flex flex-col gap-6 text-sm leading-relaxed text-charcoal/75">
            {children}
          </div>
        </Container>
      </section>
    </>
  );
}
