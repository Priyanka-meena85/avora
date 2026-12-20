"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isAllowedImageUrl } from "@/lib/catalog";
import { destinations as builtInDestinations } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";

const builtIn = new Set(builtInDestinations.map((d) => d.slug));

const schema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes.").max(60),
  name: z.string().trim().min(2, "Enter a name.").max(80),
  country: z.string().trim().min(2, "Enter the country.").max(80),
  region: z.enum(["domestic", "international"]),
  tagline: z.string().trim().min(5, "Write a short tagline.").max(150),
  image: z.string().trim().refine(isAllowedImageUrl, "Use an uploaded image or an images.unsplash.com URL."),
});

export async function saveDestination(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("destinations.save", async () => {
    const actor = await requireStaffAction("packages", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const isNew = form.get("isNew") === "1";
    const existing = await prisma.destination.findUnique({ where: { slug: d.slug } });
    if (isNew && (existing || builtIn.has(d.slug))) return fail("A destination with that slug already exists.");
    const { slug, ...data } = d;
    const hidden = form.get("hidden") === "on";
    await prisma.destination.upsert({ where: { slug }, update: { data, hidden }, create: { slug, data, hidden, custom: !builtIn.has(slug) } });
    await audit(actor, isNew ? "destination.create" : "destination.update", "Destination", slug, { hidden });
    revalidatePath("/destinations");
    revalidatePath("/", "layout");
    return ok("Saved.", "/admin/destinations");
  });
}
