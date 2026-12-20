import { cache } from "react";
import { packages as staticPackages, journalPosts as staticPosts, images } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";
import type { TourCategory, TourPackage } from "@/types";

/**
 * Package catalog = built-in packages overlaid with database rows.
 * A row for a built-in slug overrides it (or hides it); a row with custom=true is a new package.
 * If the database is unreachable the built-in catalog is served, so the public site never breaks.
 */
export interface Catalog {
  packages: TourPackage[];
  getPackageBySlug: (slug: string) => TourPackage | undefined;
  getPackagesByCategory: (c: TourCategory) => TourPackage[];
  getPackagesByDestination: (d: string) => TourPackage[];
}

export function buildCatalog(rows: { slug: string; data: unknown; hidden: boolean; custom: boolean }[]): Catalog {
  const bySlug = new Map<string, TourPackage>(staticPackages.map((p) => [p.slug, p]));
  const hidden = new Set<string>();
  for (const r of rows) {
    if (r.hidden) hidden.add(r.slug);
    const data = r.data as Partial<TourPackage> | null;
    if (!data || typeof data !== "object") continue;
    const base = bySlug.get(r.slug);
    if (base) bySlug.set(r.slug, { ...base, ...data, slug: r.slug });
    else if (r.custom) bySlug.set(r.slug, { ...(data as TourPackage), slug: r.slug });
  }
  const list = [...bySlug.values()].filter((p) => !hidden.has(p.slug));
  return {
    packages: list,
    getPackageBySlug: (slug) => bySlug.get(slug),
    getPackagesByCategory: (c) => list.filter((p) => p.category === c),
    getPackagesByDestination: (d) => list.filter((p) => p.destinationSlug === d),
  };
}

export const getCatalog = cache(async (): Promise<Catalog> => {
  try {
    return buildCatalog(await prisma.package.findMany());
  } catch (error) {
    console.error("[catalog] falling back to built-in packages:", error);
    return buildCatalog([]);
  }
});

export interface JournalPost {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  readMinutes: number;
  body?: string;
}

export const getJournal = cache(async (): Promise<JournalPost[]> => {
  const builtIn: JournalPost[] = staticPosts.map((p) => ({ ...p }));
  try {
    const rows = await prisma.post.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" } });
    const dbPosts: JournalPost[] = rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      excerpt: r.excerpt,
      image: r.image || images.forestRoad,
      readMinutes: Math.max(1, Math.round(r.body.split(/\s+/).length / 200)),
      body: r.body,
    }));
    const slugs = new Set(dbPosts.map((p) => p.slug));
    return [...dbPosts, ...builtIn.filter((p) => !slugs.has(p.slug))];
  } catch (error) {
    console.error("[catalog] journal fallback:", error);
    return builtIn;
  }
});

/** Image sources allowed for packages and posts: our own media library or the Unsplash host next/image is configured for. */
export function isAllowedImageUrl(url: string): boolean {
  return /^\/api\/media\/[a-z0-9]+$/i.test(url) || /^https:\/\/images\.unsplash\.com\/[\w\-./?=&%]+$/.test(url);
}
