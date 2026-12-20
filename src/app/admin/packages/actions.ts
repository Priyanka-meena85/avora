"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isAllowedImageUrl } from "@/lib/catalog";
import { packages as builtInPackages } from "@/lib/demo-data";
import { getCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";

const builtIn = new Set(builtInPackages.map((p) => p.slug));

const schema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes.").max(80),
  title: z.string().trim().min(3, "Enter a title.").max(120),
  destinationSlug: z.string().min(1, "Choose a destination."),
  category: z.enum(["domestic", "international", "luxury", "honeymoon", "family", "adventure", "group"]),
  image: z.string().trim().refine(isAllowedImageUrl, "Use an uploaded image or an images.unsplash.com URL."),
  durationDays: z.coerce.number().int().min(1).max(60),
  durationNights: z.coerce.number().int().min(0).max(60),
  priceFromInr: z.coerce.number().int().min(1000, "Price looks too low.").max(10_000_000),
  highlights: z.string().trim().min(3, "Add at least one highlight.").max(1500),
  overview: z.string().trim().max(2000),
  itinerary: z.string().trim().max(8000),
  inclusions: z.string().trim().max(2000),
  exclusions: z.string().trim().max(2000),
  gallery: z.string().trim().max(2000),
});

export async function savePackage(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("packages.save", async () => {
    const actor = await requireStaffAction("packages", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const dest = (await getCatalog()).destinations.find((x) => x.slug === d.destinationSlug);
    if (!dest) return fail("Choose a destination.");
    const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);
    const gallery = lines(d.gallery).slice(0, 12);
    if (gallery.some((u) => !isAllowedImageUrl(u))) return fail("Gallery images must be uploaded images or images.unsplash.com URLs.");
    const itinerary = lines(d.itinerary).slice(0, 60).map((l) => {
      const [title, ...rest] = l.split("|");
      return { title: title.trim().slice(0, 100), description: rest.join("|").trim().slice(0, 600) };
    });
    if (itinerary.some((i) => !i.title || !i.description)) return fail("Itinerary lines must look like: Title | Description.");
    const isNew = form.get("isNew") === "1";
    const existing = await prisma.package.findUnique({ where: { slug: d.slug } });
    if (isNew && (existing || builtIn.has(d.slug))) return fail("A package with that slug already exists.");
    const data = {
      title: d.title, destinationSlug: dest.slug, destinationName: dest.name, country: dest.country, category: d.category,
      image: d.image, durationDays: d.durationDays, durationNights: d.durationNights, priceFromInr: d.priceFromInr,
      highlights: lines(d.highlights).slice(0, 12),
      overview: d.overview || undefined, itinerary: itinerary.length ? itinerary : undefined,
      inclusions: lines(d.inclusions).slice(0, 20), exclusions: lines(d.exclusions).slice(0, 20), gallery,
      featured: form.get("featured") === "on", bestseller: form.get("bestseller") === "on",
      rating: existing ? (existing.data as { rating?: number }).rating ?? 4.8 : 4.8,
      reviewCount: existing ? (existing.data as { reviewCount?: number }).reviewCount ?? 0 : 0,
    };
    const hidden = form.get("hidden") === "on";
    await prisma.package.upsert({ where: { slug: d.slug }, update: { data, hidden }, create: { slug: d.slug, data, hidden, custom: !builtIn.has(d.slug) } });
    await audit(actor, isNew ? "package.create" : "package.update", "Package", d.slug, { price: d.priceFromInr, hidden });
    revalidatePath("/admin/packages");
    revalidatePath(`/packages/${d.slug}`);
    revalidatePath("/", "layout");
    return ok(isNew ? "Package created." : "Package saved.", "/admin/packages");
  });
}
