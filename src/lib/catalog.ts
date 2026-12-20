import { cache } from "react";
import { packages as staticPackages, destinations as staticDestinations, journalPosts as staticPosts, images } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";
import type { Destination, TourCategory, TourPackage } from "@/types";

/**
 * Package catalog = built-in packages overlaid with database rows.
 * A row for a built-in slug overrides it (or hides it); a row with custom=true is a new package.
 * If the database is unreachable the built-in catalog is served, so the public site never breaks.
 */
export interface Catalog {
  packages: TourPackage[];
  destinations: Destination[];
  getDestinationBySlug: (slug: string) => Destination | undefined;
  getPackageBySlug: (slug: string) => TourPackage | undefined;
  getPackagesByCategory: (c: TourCategory) => TourPackage[];
  getPackagesByDestination: (d: string) => TourPackage[];
}

type Row = { slug: string; data: unknown; hidden: boolean; custom: boolean };

function overlay<T extends { slug: string }>(base: T[], rows: Row[]): { all: Map<string, T>; hidden: Set<string> } {
  const all = new Map<string, T>(base.map((p) => [p.slug, p]));
  const hidden = new Set<string>();
  for (const r of rows) {
    if (r.hidden) hidden.add(r.slug);
    const data = r.data as Partial<T> | null;
    if (!data || typeof data !== "object") continue;
    const cur = all.get(r.slug);
    if (cur) all.set(r.slug, { ...cur, ...data, slug: r.slug });
    else if (r.custom) all.set(r.slug, { ...(data as T), slug: r.slug });
  }
  return { all, hidden };
}

export function buildCatalog(rows: Row[], destRows: Row[] = []): Catalog {
  const { all: bySlug, hidden } = overlay<TourPackage>(staticPackages, rows);
  const list = [...bySlug.values()].filter((p) => !hidden.has(p.slug));
  const dests = overlay(staticDestinations, destRows);
  const destList = [...dests.all.values()].filter((d) => !dests.hidden.has(d.slug)).map((d) => ({ ...d, packageCount: list.filter((p) => p.destinationSlug === d.slug).length }));
  return {
    packages: list,
    destinations: destList,
    getDestinationBySlug: (slug) => destList.find((d) => d.slug === slug),
    getPackageBySlug: (slug) => bySlug.get(slug),
    getPackagesByCategory: (c) => list.filter((p) => p.category === c),
    getPackagesByDestination: (d) => list.filter((p) => p.destinationSlug === d),
  };
}

export const getCatalog = cache(async (): Promise<Catalog> => {
  try {
    const [pk, ds] = await Promise.all([prisma.package.findMany(), prisma.destination.findMany()]);
    return buildCatalog(pk, ds);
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
