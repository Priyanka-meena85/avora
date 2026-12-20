import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { formatNumber } from "@/lib/business";

/** Atomically allocate the next number for a prefix, e.g. TRV-2026-0001. Safe under concurrency. */
export async function nextNumber(
  prefix: "TRV" | "QUO" | "INV",
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<string> {
  const year = new Date().getUTCFullYear();
  const row = await db.counter.upsert({
    where: { key: `${prefix}-${year}` },
    update: { value: { increment: 1 } },
    create: { key: `${prefix}-${year}`, value: 1 },
  });
  return formatNumber(prefix, year, row.value);
}
