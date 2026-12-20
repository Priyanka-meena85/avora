"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { prisma } from "@/lib/prisma";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const createSchema = z.object({
  customerId: z.string().min(1, "Choose a customer."),
  country: z.string().trim().min(2, "Enter the country.").max(80),
  bookingNumber: z.preprocess(blank, z.string().trim().max(30).optional()),
  notes: z.preprocess(blank, z.string().trim().max(1000).optional()),
});

export async function createVisa(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("visa.create", async () => {
    const actor = await requireStaffAction("visa", "manage");
    const parsed = createSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    if (!(await prisma.customer.findFirst({ where: { id: d.customerId, deletedAt: null } }))) return fail("Customer not found.");
    const booking = d.bookingNumber ? await prisma.booking.findFirst({ where: { number: d.bookingNumber, customerId: d.customerId } }) : null;
    if (d.bookingNumber && !booking) return fail("That booking number doesn't belong to this customer.");
    const v = await prisma.visaApplication.create({ data: { customerId: d.customerId, country: d.country, bookingId: booking?.id ?? null, notes: d.notes ?? null, assignedToId: actor.id } });
    await audit(actor, "visa.create", "VisaApplication", v.id);
    revalidatePath("/admin/visa");
    return ok("Visa application created.", `/admin/visa/${v.id}`);
  });
}

const updateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["documents_pending", "submitted", "approved", "rejected"]),
  expiryDate: z.string().refine((v) => v === "" || isIsoDate(v), "Invalid expiry date."),
  notes: z.string().trim().max(1000),
});

export async function updateVisa(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("visa.update", async () => {
    const actor = await requireStaffAction("visa", "manage");
    const parsed = updateSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const before = await prisma.visaApplication.findUnique({ where: { id: d.id } });
    if (!before) return fail("Application not found.");
    if (d.status === "approved" && !d.expiryDate) return fail("Enter the visa expiry date when marking it approved.");
    await prisma.visaApplication.update({
      where: { id: d.id },
      data: { status: d.status, expiryDate: d.expiryDate ? toDbDate(d.expiryDate) : null, notes: d.notes || null, expiryNotifiedAt: d.expiryDate !== (before.expiryDate?.toISOString().slice(0, 10) ?? "") ? null : before.expiryNotifiedAt },
    });
    await audit(actor, "visa.update", "VisaApplication", d.id, { status: [before.status, d.status] });
    revalidatePath(`/admin/visa/${d.id}`);
    revalidatePath("/admin/visa");
    return ok("Saved.");
  });
}

export async function deleteDocument(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("visa.deleteDoc", async () => {
    const actor = await requireStaffAction("visa", "manage");
    const id = String(form.get("id") ?? "");
    const doc = await prisma.document.findUnique({ where: { id }, select: { id: true, visaApplicationId: true, filename: true } });
    if (!doc) return fail("Document not found.");
    await prisma.document.delete({ where: { id } });
    await audit(actor, "document.delete", "VisaApplication", doc.visaApplicationId, { documentId: id, filename: doc.filename });
    revalidatePath(`/admin/visa/${doc.visaApplicationId}`);
    return ok("Document deleted.");
  });
}
