"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  category: z.enum(EXPENSE_CATEGORIES),
  amountInr: z.coerce.number().int("Whole rupees only.").min(1, "Enter an amount.").max(1_000_000_000),
  date: z.string().refine(isIsoDate, "Choose a date."),
  description: z.string().trim().max(300).optional(),
  vendorId: z.string().optional(),
});

export async function addExpense(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("expenses.add", async () => {
    const actor = await requireStaffAction("expenses", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    if (d.vendorId && !(await prisma.vendor.findFirst({ where: { id: d.vendorId, deletedAt: null } }))) return fail("Vendor not found.");
    const e = await prisma.expense.create({
      data: { category: d.category, amountInr: d.amountInr, date: toDbDate(d.date), description: d.description || null, vendorId: d.vendorId || null, createdById: actor.id },
    });
    await audit(actor, "expense.add", "Expense", e.id, { amount: d.amountInr, category: d.category });
    revalidatePath("/admin/expenses");
    return ok("Expense added.");
  });
}

export async function deleteExpense(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("expenses.delete", async () => {
    const actor = await requireStaffAction("expenses", "manage");
    const id = String(form.get("id") ?? "");
    const e = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
    if (!e) return fail("Expense not found.");
    await prisma.expense.update({ where: { id }, data: { deletedAt: new Date() } });
    await audit(actor, "expense.delete", "Expense", id, { amount: e.amountInr, category: e.category });
    revalidatePath("/admin/expenses");
    return ok("Expense removed.");
  });
}
