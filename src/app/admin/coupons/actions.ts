"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { isUniqueViolation } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const schema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,20}$/, "Code: 3–20 letters, numbers, - or _."),
    percentOff: z.preprocess(blank, z.coerce.number().int().min(1).max(90).optional()),
    amountOff: z.preprocess(blank, z.coerce.number().int().min(1).max(10_000_000).optional()),
    expiresAt: z.preprocess(blank, z.string().refine(isIsoDate, "Invalid expiry date.").optional()),
    usageLimit: z.preprocess(blank, z.coerce.number().int().min(1).max(1_000_000).optional()),
  })
  .refine((c) => (c.percentOff ? 1 : 0) + (c.amountOff ? 1 : 0) === 1, { message: "Set either a percentage or a flat amount (not both)." });

export async function createCoupon(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("coupons.create", async () => {
    const actor = await requireStaffAction("marketing", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    try {
      const c = await prisma.coupon.create({ data: { code: d.code, percentOff: d.percentOff ?? null, amountOff: d.amountOff ?? null, expiresAt: d.expiresAt ? toDbDate(d.expiresAt) : null, usageLimit: d.usageLimit ?? null } });
      await audit(actor, "coupon.create", "Coupon", c.id, { code: d.code });
    } catch (e) {
      if (isUniqueViolation(e)) return fail("That code already exists.");
      throw e;
    }
    revalidatePath("/admin/coupons");
    return ok(`Coupon ${d.code} created.`);
  });
}

export async function toggleCoupon(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("coupons.toggle", async () => {
    const actor = await requireStaffAction("marketing", "manage");
    const id = String(form.get("id") ?? "");
    const c = await prisma.coupon.findUnique({ where: { id } });
    if (!c) return fail("Coupon not found.");
    await prisma.coupon.update({ where: { id }, data: { active: !c.active } });
    await audit(actor, c.active ? "coupon.deactivate" : "coupon.activate", "Coupon", id);
    revalidatePath("/admin/coupons");
    return ok(c.active ? "Deactivated." : "Activated.");
  });
}
