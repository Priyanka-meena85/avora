"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getCatalog } from "@/lib/catalog";
import { datesForWeekdays, isIsoDate, toDbDate } from "@/lib/departures";

export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

const optionalInt = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v)))
  .pipe(z.number().int().positive().nullable());

const baseSchema = z.object({
  packageSlug: z.string().min(1),
  seats: optionalInt,
  priceInr: optionalInt,
});

function refresh(slug: string) {
  revalidatePath("/admin/departures");
  revalidatePath(`/packages/${slug}`);
}

async function insertDates(
  actor: { id: string; email: string },
  packageSlug: string,
  dates: string[],
  seats: number | null,
  priceInr: number | null,
): Promise<ActionResult> {
  if (dates.length === 0) return { ok: false, error: "No dates matched." };
  const result = await prisma.departure.createMany({
    data: dates.map((d) => ({ packageSlug, date: toDbDate(d), seats, priceInr })),
    skipDuplicates: true,
  });
  refresh(packageSlug);
  await audit(actor, "departure.add", "Departure", packageSlug, { dates: dates.slice(0, 50), added: result.count });
  const skipped = dates.length - result.count;
  return {
    ok: true,
    message: `Added ${result.count} date${result.count === 1 ? "" : "s"}${
      skipped ? ` (${skipped} already existed)` : ""
    }.`,
  };
}

export async function addDepartures(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  try {
    const actor = await requireStaffAction("departures", "manage");
    const base = baseSchema.safeParse({
      packageSlug: form.get("packageSlug"),
      seats: form.get("seats") ?? "",
      priceInr: form.get("priceInr") ?? "",
    });
    if (!base.success) return { ok: false, error: base.error.issues[0]?.message ?? "Invalid input." };
    const { packageSlug, seats, priceInr } = base.data;
    if (!(await getCatalog()).getPackageBySlug(packageSlug)) return { ok: false, error: "Unknown package." };

    const mode = form.get("mode");
    if (mode === "single") {
      const date = String(form.get("date") ?? "");
      if (!isIsoDate(date)) return { ok: false, error: "Pick a valid date." };
      return await insertDates(actor, packageSlug, [date], seats, priceInr);
    }

    // Recurring: every selected weekday between from and to.
    const from = String(form.get("from") ?? "");
    const to = String(form.get("to") ?? "");
    if (!isIsoDate(from) || !isIsoDate(to)) return { ok: false, error: "Pick a start and end date." };
    if (to < from) return { ok: false, error: "End date must be after the start date." };
    const weekdays = form
      .getAll("weekday")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
    if (weekdays.length === 0) return { ok: false, error: "Select at least one day of the week." };
    return await insertDates(actor, packageSlug, datesForWeekdays(from, to, weekdays), seats, priceInr);
  } catch (error) {
    console.error("[admin/departures] add failed:", error);
    return { ok: false, error: "Couldn't save. Please try again." };
  }
}

export async function deleteDeparture(form: FormData): Promise<void> {
  const actor = await requireStaffAction("departures", "manage");
  const id = String(form.get("id") ?? "");
  const row = await prisma.departure.findUnique({ where: { id } });
  if (!row) return;
  await prisma.departure.delete({ where: { id } });
  await audit(actor, "departure.delete", "Departure", id, { packageSlug: row.packageSlug, date: row.date.toISOString().slice(0, 10) });
  refresh(row.packageSlug);
}
