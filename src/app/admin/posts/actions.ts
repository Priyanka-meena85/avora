"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isAllowedImageUrl } from "@/lib/catalog";
import { journalPosts } from "@/lib/demo-data";
import { isUniqueViolation } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

const builtInSlugs = new Set(journalPosts.map((p) => p.slug));

const schema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes.").max(80),
  title: z.string().trim().min(3, "Enter a title.").max(150),
  excerpt: z.string().trim().min(10, "Write a short excerpt.").max(300),
  body: z.string().trim().min(50, "The article is too short.").max(30000),
  image: z.string().trim().refine((v) => v === "" || isAllowedImageUrl(v), "Use an uploaded image or an images.unsplash.com URL."),
});

export async function savePost(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("posts.save", async () => {
    const actor = await requireStaffAction("cms", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const { id, ...d } = parsed.data;
    const published = form.get("published") === "on";
    try {
      if (id) {
        const cur = await prisma.post.findUnique({ where: { id } });
        if (!cur) return fail("Post not found.");
        await prisma.post.update({ where: { id }, data: { ...d, image: d.image || null, published, publishedAt: published ? (cur.publishedAt ?? new Date()) : null } });
        await audit(actor, "post.update", "Post", id, { published });
      } else {
        if (builtInSlugs.has(d.slug) && !published) return fail("That slug belongs to a built-in article; publish to override it or pick another slug.");
        const p = await prisma.post.create({ data: { ...d, image: d.image || null, published, publishedAt: published ? new Date() : null } });
        await audit(actor, "post.create", "Post", p.id, { published });
      }
    } catch (e) {
      if (isUniqueViolation(e)) return fail("That slug is already used.");
      throw e;
    }
    revalidatePath("/admin/posts");
    revalidatePath("/travel-journal");
    revalidatePath(`/travel-journal/${d.slug}`);
    return ok("Saved.", "/admin/posts");
  });
}

export async function deletePost(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("posts.delete", async () => {
    const actor = await requireStaffAction("cms", "manage");
    const id = String(form.get("id") ?? "");
    const p = await prisma.post.findUnique({ where: { id } });
    if (!p) return fail("Post not found.");
    await prisma.post.delete({ where: { id } });
    await audit(actor, "post.delete", "Post", id, { slug: p.slug });
    revalidatePath("/admin/posts");
    revalidatePath("/travel-journal");
    return ok("Deleted.");
  });
}
