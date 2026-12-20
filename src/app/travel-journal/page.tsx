import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { images } from "@/lib/demo-data";
import { getJournal } from "@/lib/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Travel Journal",
  description: "Stories and guides for the curious traveller.",
};

export default async function TravelJournalPage() {
  const journalPosts = await getJournal();
  return (
    <>
      <PageHero
        eyebrow="Travel Journal"
        title="Stories & Guides"
        description="Field notes from the destinations we design journeys for."
        image={images.kyoto}
      />
      <section className="bg-ivory py-16">
        <Container>
          <RevealGroup className="grid grid-cols-1 gap-8 md:grid-cols-3" stagger={0.08}>
            {journalPosts.map((post) => (
              <RevealItem key={post.slug}>
                <Link href={`/travel-journal/${post.slug}`} className="group flex flex-col gap-4">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
                    <Image
                      src={post.image}
                      alt={post.title}
                      fill
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <span className="text-xs uppercase tracking-wide text-charcoal/70">
                    {post.readMinutes} Min Read
                  </span>
                  <h2 className="font-display text-xl font-semibold text-forest leading-snug group-hover:underline">
                    {post.title}
                  </h2>
                  <p className="text-sm text-charcoal/70 leading-relaxed">{post.excerpt}</p>
                </Link>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>
    </>
  );
}
