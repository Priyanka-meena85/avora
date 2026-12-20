"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, userError, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const opt = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());

const customerSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(120),
    email: z.preprocess(blank, z.email("Enter a valid email.").trim().toLowerCase().optional()),
    phone: z.preprocess(blank, z.string().trim().min(6, "Phone looks too short.").max(20).optional()),
    address: opt(300),
    preferences: opt(500),
    notes: opt(2000),
  })
  .refine((c) => c.email || c.phone, { message: "Provide an email or a phone number." });

function parse(form: FormData) {
  return customerSchema.safeParse(Object.fromEntries(form));
}

export async function createCustomer(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("customers.create", async () => {
    const actor = await requireStaffAction("customers", "manage");
    const parsed = parse(form);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    if (d.email) {
      const dup = await prisma.customer.findFirst({ where: { email: d.email, deletedAt: null } });
      if (dup) return fail("A customer with that email already exists.");
    }
    const c = await prisma.customer.create({ data: { ...d, createdById: actor.id } });
    await audit(actor, "customer.create", "Customer", c.id);
    revalidatePath("/admin/customers");
    return ok(`Customer ${c.name} created.`);
  });
}

export async function updateCustomer(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("customers.update", async () => {
    const actor = await requireStaffAction("customers", "manage");
    const id = String(form.get("id") ?? "");
    const parsed = parse(form);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const existing = await prisma.customer.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return fail("Customer not found.");
    const d = parsed.data;
    if (d.email && d.email !== existing.email) {
      const dup = await prisma.customer.findFirst({ where: { email: d.email, deletedAt: null, id: { not: id } } });
      if (dup) return fail("Another customer already uses that email.");
    }
    await prisma.customer.update({
      where: { id },
      data: {
        name: d.name,
        email: d.email ?? null,
        phone: d.phone ?? null,
        address: d.address ?? null,
        preferences: d.preferences ?? null,
        notes: d.notes ?? null,
      },
    });
    await audit(actor, "customer.update", "Customer", id);
    revalidatePath(`/admin/customers/${id}`);
    revalidatePath("/admin/customers");
    return ok("Saved.");
  });
}

export async function deleteCustomer(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("customers.delete", async () => {
    const actor = await requireStaffAction("customers", "manage");
    const id = String(form.get("id") ?? "");
    const active = await prisma.booking.count({
      where: { customerId: id, deletedAt: null, status: { in: ["pending", "confirmed"] } },
    });
    if (active > 0) return fail("This customer has active bookings and can't be deleted.");
    await prisma.customer.update({ where: { id }, data: { deletedAt: new Date() } });
    await audit(actor, "customer.delete", "Customer", id);
    revalidatePath("/admin/customers");
    return ok("Customer archived.");
  });
}

/** Lead -> customer: reuse a matching customer (by email) or create one, then link the enquiry. */
export async function convertLead(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("customers.convertLead", async () => {
    const actor = await requireStaffAction("customers", "manage");
    await requireStaffAction("leads", "manage");
    const enquiryId = String(form.get("enquiryId") ?? "");
    const enquiry = await prisma.enquiry.findUnique({ where: { id: enquiryId } });
    if (!enquiry) return userError("Enquiry not found.");
    if (enquiry.customerId) return ok("Already converted.");

    const email = enquiry.email.toLowerCase();
    const customer =
      (await prisma.customer.findFirst({ where: { email, deletedAt: null } })) ??
      (await prisma.customer.create({
        data: { name: enquiry.name, email, phone: enquiry.phone ?? undefined, createdById: actor.id },
      }));
    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { customerId: customer.id, status: enquiry.status === "new" ? "contacted" : enquiry.status },
    });
    await audit(actor, "lead.convert", "Enquiry", enquiryId, { customerId: customer.id });
    revalidatePath("/admin/leads");
    revalidatePath("/admin/customers");
    return ok(`Linked to customer ${customer.name}.`);
  });
}
