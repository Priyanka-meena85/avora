import Container from "@/components/ui/Container";
import NewsletterForm from "@/components/layout/NewsletterForm";

export default function NewsletterBanner() {
  return (
    <section className="bg-charcoal py-20 text-white">
      <Container className="flex flex-col items-center gap-6 text-center">
        <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold">
          Stay Inspired
        </span>
        <h2 className="font-display max-w-xl text-3xl font-medium text-balance md:text-4xl">
          Journeys, offers and stories — delivered occasionally, never excessively.
        </h2>
        <NewsletterForm />
      </Container>
    </section>
  );
}
