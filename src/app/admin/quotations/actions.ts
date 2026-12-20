"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { computeQuote, type LineItem } from "@/lib/business";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { getCatalog } from "@/lib/catalog";
import { sendEmail } from "@/lib/email";
import { nextNumber } from "@/lib/numbering";
import { QUOTE_LINES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

const metaSchema = z.object({
  customerId: z.string().min(1, "Choose a customer."),
  enquiryId: z.string().optional(),
  packageSlug: z.string().optional(),
  title: z.string().trim().min(1, "Title is required.").max(150),
  discountInr: z.coerce.number().int().min(0).max(100_000_000),
  taxPercent: z.coerce.number().int().min(0).max(40),
  validUntil: z.string().refine(isIsoDate, "Choose a valid 'valid until' date."),
  notes: z.string().trim().max(2000).optional(),
});

function readItems(form: FormData): LineItem[] {
  const items: LineItem[] = [];
  for (let i = 0; i < QUOTE_LINES; i++) {
    const description = String(form.get(`desc_${i}`) ?? "").trim();
    if (!description) continue;
    const qty = Number(form.get(`qty_${i}`));
    const unitPriceInr = Number(form.get(`price_${i}`));
    if (!Number.isInteger(qty) || qty < 1 || qty > 1000) throw new Error("USER:Quantity must be a whole number of 1 or more.");
    if (!Number.isInteger(unitPriceInr) || unitPriceInr < 0 || unitPriceInr > 100_000_000) throw new Error("USER:Price must be a whole number of rupees.");
    items.push({ description: description.slice(0, 200), qty, unitPriceInr });
  }
  return items;
}

export async function createQuotation(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { getPackageBySlug } = await getCatalog();
  return guarded("quotations.create", async () => {
    const actor = await requireStaffAction("quotations", "manage");
    const meta = metaSchema.safeParse(Object.fromEntries(form));
    if (!meta.success) return fail(meta.error.issues[0]?.message ?? "Invalid input.");
    const items = readItems(form);
    if (items.length === 0) return fail("Add at least one line item.");
    const m = meta.data;

    const customer = await prisma.customer.findFirst({ where: { id: m.customerId, deletedAt: null } });
    if (!customer) return fail("Customer not found.");
    if (m.packageSlug && !getPackageBySlug(m.packageSlug)) return fail("Unknown package.");

    let totals;
    try {
      totals = computeQuote(items, m.discountInr, m.taxPercent);
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Invalid amounts.");
    }

    const quotation = await prisma.$transaction(async (tx) => {
      const number = await nextNumber("QUO", tx);
      return tx.quotation.create({
        data: {
          number,
          customerId: customer.id,
          enquiryId: m.enquiryId || null,
          packageSlug: m.packageSlug || null,
          title: m.title,
          items: items as unknown as Prisma.InputJsonValue,
          discountInr: m.discountInr,
          taxPercent: m.taxPercent,
          totalInr: totals.total,
          validUntil: toDbDate(m.validUntil),
          notes: m.notes || null,
          createdById: actor.id,
        },
      });
    });
    if (m.enquiryId) {
      await prisma.enquiry.updateMany({ where: { id: m.enquiryId, status: { in: ["new", "contacted"] } }, data: { status: "quoted" } });
    }
    await audit(actor, "quotation.create", "Quotation", quotation.id, { number: quotation.number, total: totals.total });
    revalidatePath("/admin/quotations");
    return ok(`Quotation ${quotation.number} created.`, `/admin/quotations/${quotation.id}`);
  });
}

const STATUS_FLOW: Record<string, string[]> = {
  draft: ["sent"],
  sent: ["accepted", "rejected", "expired"],
  accepted: [],
  rejected: [],
  expired: [],
};

export async function setQuotationStatus(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("quotations.status", async () => {
    const actor = await requireStaffAction("quotations", "manage");
    const id = String(form.get("id") ?? "");
    const to = String(form.get("to") ?? "");
    const q = await prisma.quotation.findFirst({ where: { id, deletedAt: null }, include: { customer: true } });
    if (!q) return fail("Quotation not found.");
    if (!STATUS_FLOW[q.status]?.includes(to)) return fail(`Can't move a ${q.status} quotation to ${to}.`);

    await prisma.quotation.update({ where: { id }, data: { status: to as "sent" | "accepted" | "rejected" | "expired" } });

    if (to === "sent" && q.customer.email) {
      const link = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/contact`;
      await sendEmail({
        to: q.customer.email,
        subject: `Your travel quotation ${q.number}`,
        html: `<p>Hello ${escapeHtml(q.customer.name)},</p><p>Your quotation <strong>${escapeHtml(q.number)}</strong> (${escapeHtml(q.title)}) totalling INR ${q.totalInr.toLocaleString("en-IN")} is ready. It is valid until ${q.validUntil.toISOString().slice(0, 10)}.</p><p>Reply to this email or <a href="${link}">contact us</a> to proceed.</p>`,
      });
    }
    await audit(actor, `quotation.${to}`, "Quotation", id, { number: q.number });
    revalidatePath(`/admin/quotations/${id}`);
    revalidatePath("/admin/quotations");
    return ok(to === "sent" ? (q.customer.email ? "Marked as sent and emailed to the customer." : "Marked as sent (customer has no email).") : `Marked ${to}.`);
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
