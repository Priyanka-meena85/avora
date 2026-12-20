"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isAllowedImageUrl } from "@/lib/catalog";
import { destinations, packages as builtInPackages } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";

const builtIn = new Set(builtInPackages.map((p) => p.slug));

const schema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes.").max(80),
  title: z.string().trim().min(3, "Enter a title.").max(120),
  destinationSlug: z.string().refine((s) => destinations.some((d) => d.slug === s), "Choose a destination."),
  category: z.enum(["domestic", "international", "luxury", "honeymoon", "family", "adventure", "group"]),
  image: z.string().trim().refine(isAllowedImageUrl, "Use an uploaded image or an images.unsplash.com URL."),
  durationDays: z.coerce.number().int().min(1).max(60),
  durationNights: z.coerce.number().int().min(0).max(60),
  priceFromInr: z.coerce.number().int().min(1000, "Price looks too low.").max(10_000_000),
  highlights: z.string().trim().min(3, "Add at least one highlight.").max(1500),
});

export async function savePackage(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("packages.save", async () => {
    const actor = await requireStaffAction("packages", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const dest = destinations.find((x) => x.slug === d.destinationSlug)!;
    const isNew = form.get("isNew") === "1";
    const existing = await prisma.package.findUnique({ where: { slug: d.slug } });
    if (isNew && (existing || builtIn.has(d.slug))) return fail("A package with that slug already exists.");
    const data = {
      title: d.title, destinationSlug: dest.slug, destinationName: dest.name, country: dest.country, category: d.category,
      image: d.image, durationDays: d.durationDays, durationNights: d.durationNights, priceFromInr: d.priceFromInr,
      highlights: d.highlights.split("\n").map((h) => h.trim()).filter(Boolean).slice(0, 12),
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
