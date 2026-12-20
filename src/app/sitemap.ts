import type { MetadataRoute } from "next";
import { destinations } from "@/lib/demo-data";
import { getCatalog, getJournal } from "@/lib/catalog";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/destinations", changeFrequency: "weekly", priority: 0.9 },
  { path: "/explore-tours", changeFrequency: "weekly", priority: 0.9 },
  { path: "/domestic-tours", changeFrequency: "weekly", priority: 0.8 },
  { path: "/international-tours", changeFrequency: "weekly", priority: 0.8 },
  { path: "/luxury-holidays", changeFrequency: "weekly", priority: 0.8 },
  { path: "/honeymoon-packages", changeFrequency: "weekly", priority: 0.8 },
  { path: "/family-holidays", changeFrequency: "weekly", priority: 0.8 },
  { path: "/adventure-tours", changeFrequency: "weekly", priority: 0.8 },
  { path: "/group-tours", changeFrequency: "weekly", priority: 0.8 },
  { path: "/custom-trip-planner", changeFrequency: "monthly", priority: 0.7 },
  { path: "/travel-journal", changeFrequency: "weekly", priority: 0.7 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faqs", changeFrequency: "monthly", priority: 0.5 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms-and-conditions", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookie-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cancellation-and-refund-policy", changeFrequency: "yearly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { packages } = await getCatalog();
  const journalPosts = await getJournal();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const destinationEntries: MetadataRoute.Sitemap = destinations.map((d) => ({
    url: `${SITE_URL}/destinations/${d.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const packageEntries: MetadataRoute.Sitemap = packages.map((p) => ({
    url: `${SITE_URL}/packages/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const journalEntries: MetadataRoute.Sitemap = journalPosts.map((post) => ({
    url: `${SITE_URL}/travel-journal/${post.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...staticEntries, ...destinationEntries, ...packageEntries, ...journalEntries];
}
