import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { getJournal } from "@/lib/catalog";

export default async function TravelJournal() {
  const journalPosts = (await getJournal()).slice(0, 3);
  return (
    <section className="bg-ivory py-24">
      <Container>
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="Travel Journal"
              title="Stories & Guides for the Curious Traveller"
            />
          </Reveal>
          <Reveal delay={0.15}>
            <ButtonLink href="/travel-journal" variant="ghost" showArrow>
              Read the Journal
            </ButtonLink>
          </Reveal>
        </div>

        <RevealGroup className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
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
                <h3 className="font-display text-xl font-semibold text-forest leading-snug group-hover:underline">
                  {post.title}
                </h3>
                <p className="text-sm text-charcoal/70 leading-relaxed">{post.excerpt}</p>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
