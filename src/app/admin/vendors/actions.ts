"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { prisma } from "@/lib/prisma";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const vendorSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  category: z.string().trim().min(1, "Category is required.").max(60),
  contactName: z.preprocess(blank, z.string().trim().max(120).optional()),
  phone: z.preprocess(blank, z.string().trim().max(20).optional()),
  email: z.preprocess(blank, z.email("Enter a valid email.").optional()),
  notes: z.preprocess(blank, z.string().trim().max(1000).optional()),
});

export async function createVendor(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("vendors.create", async () => {
    const actor = await requireStaffAction("vendors", "manage");
    const parsed = vendorSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const v = await prisma.vendor.create({ data: parsed.data });
    await audit(actor, "vendor.create", "Vendor", v.id);
    revalidatePath("/admin/vendors");
    return ok(`Vendor ${v.name} added.`);
  });
}

const paySchema = z.object({
  vendorId: z.string().min(1),
  amountInr: z.coerce.number().int().min(1, "Enter an amount.").max(1_000_000_000),
  paidOn: z.string().refine(isIsoDate, "Choose a date."),
  bookingId: z.preprocess(blank, z.string().optional()),
  reference: z.preprocess(blank, z.string().trim().max(100).optional()),
});

export async function recordVendorPayment(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("vendors.pay", async () => {
    const actor = await requireStaffAction("vendors", "manage");
    const parsed = paySchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    if (!(await prisma.vendor.findFirst({ where: { id: d.vendorId, deletedAt: null } }))) return fail("Vendor not found.");
    // The form takes a human-readable booking number; resolve it to the booking's id.
    const booking = d.bookingId ? await prisma.booking.findFirst({ where: { number: d.bookingId } }) : null;
    if (d.bookingId && !booking) return fail("No booking with that number.");
    const p = await prisma.vendorPayment.create({
      data: { vendorId: d.vendorId, amountInr: d.amountInr, paidOn: toDbDate(d.paidOn), bookingId: booking?.id ?? null, reference: d.reference, createdById: actor.id },
    });
    await audit(actor, "vendor.payment", "VendorPayment", p.id, { amount: d.amountInr });
    revalidatePath(`/admin/vendors/${d.vendorId}`);
    return ok("Payment recorded.");
  });
}

export async function toggleVendor(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("vendors.toggle", async () => {
    const actor = await requireStaffAction("vendors", "manage");
    const id = String(form.get("id") ?? "");
    const v = await prisma.vendor.findFirst({ where: { id, deletedAt: null } });
    if (!v) return fail("Vendor not found.");
    await prisma.vendor.update({ where: { id }, data: { active: !v.active } });
    await audit(actor, v.active ? "vendor.deactivate" : "vendor.activate", "Vendor", id);
    revalidatePath(`/admin/vendors/${id}`);
    revalidatePath("/admin/vendors");
    return ok(v.active ? "Vendor deactivated." : "Vendor activated.");
  });
}
