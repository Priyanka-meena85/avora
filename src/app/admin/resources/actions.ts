"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isUniqueViolation } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const text = (max: number) => z.string().trim().min(1, "Required.").max(max);
const optText = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());

const hotelSchema = z.object({ name: text(120), city: text(80), country: optText(80), phone: optText(30), email: z.preprocess(blank, z.email("Enter a valid email.").optional()) });
const vehicleSchema = z.object({ registration: text(20).transform((v) => v.toUpperCase()), type: text(60), capacity: z.coerce.number().int().min(1).max(100) });
const driverSchema = z.object({ name: text(120), phone: text(30), licenseNumber: optText(40) });

export async function createResource(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("resources.create", async () => {
    const actor = await requireStaffAction("resources", "manage");
    const kind = String(form.get("kind") ?? "");
    const data = Object.fromEntries(form);
    if (kind === "hotel") {
      const p = hotelSchema.safeParse(data);
      if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid input.");
      const r = await prisma.hotel.create({ data: p.data });
      await audit(actor, "hotel.create", "Hotel", r.id);
    } else if (kind === "vehicle") {
      const p = vehicleSchema.safeParse(data);
      if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid input.");
      try {
        const r = await prisma.vehicle.create({ data: p.data });
        await audit(actor, "vehicle.create", "Vehicle", r.id);
      } catch (e) {
        if (isUniqueViolation(e)) return fail("A vehicle with that registration already exists.");
        throw e;
      }
    } else if (kind === "driver") {
      const p = driverSchema.safeParse(data);
      if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid input.");
      const r = await prisma.driver.create({ data: p.data });
      await audit(actor, "driver.create", "Driver", r.id);
    } else return fail("Unknown resource type.");
    revalidatePath("/admin/resources");
    return ok("Added.");
  });
}

export async function toggleResource(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("resources.toggle", async () => {
    const actor = await requireStaffAction("resources", "manage");
    const kind = String(form.get("kind") ?? "");
    const id = String(form.get("id") ?? "");
    const model = kind === "hotel" ? prisma.hotel : kind === "vehicle" ? prisma.vehicle : kind === "driver" ? prisma.driver : null;
    if (!model) return fail("Unknown resource type.");
    const row = await (model as typeof prisma.hotel).findUnique({ where: { id } });
    if (!row) return fail("Not found.");
    await (model as typeof prisma.hotel).update({ where: { id }, data: { active: !row.active } });
    await audit(actor, `${kind}.${row.active ? "deactivate" : "activate"}`, kind, id);
    revalidatePath("/admin/resources");
    return ok(row.active ? "Deactivated." : "Activated.");
  });
}
