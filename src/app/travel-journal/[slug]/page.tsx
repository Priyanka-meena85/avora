import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Container from "@/components/ui/Container";
import { getJournal } from "@/lib/catalog";

export const revalidate = 300;

export async function generateStaticParams() {
  const journalPosts = await getJournal();
  return journalPosts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = (await getJournal()).find((p) => p.slug === slug);
  if (!post) return {};
  return { title: post.title, description: post.excerpt };
}

export default async function JournalPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = (await getJournal()).find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <article>
      <section className="relative h-[50vh] min-h-[320px] w-full overflow-hidden">
        <Image src={post.image} alt={post.title} fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-charcoal/15 to-transparent" />
        <Container className="absolute inset-x-0 bottom-0 z-10 pb-10 text-white">
          <span className="text-xs uppercase tracking-wide text-gold">
            {post.readMinutes} Min Read
          </span>
          <h1 className="font-display mt-3 max-w-2xl text-4xl font-medium md:text-5xl">
            {post.title}
          </h1>
        </Container>
      </section>

      <section className="bg-ivory py-16">
        <Container className="max-w-2xl">
          <p className="mb-6 text-lg leading-relaxed text-charcoal/80">{post.excerpt}</p>
          {post.body ? (
            post.body.split(/\n{2,}/).map((para, i) => <p key={i} className="mb-5 leading-relaxed text-charcoal/80">{para}</p>)
          ) : (
            <p className="text-sm text-charcoal/60">The full article is coming soon.</p>
          )}
        </Container>
      </section>
    </article>
  );
}
