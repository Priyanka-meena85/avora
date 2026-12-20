// Real-database concurrency tests. They only run when INTEGRATION_DATABASE_URL points at a LOCAL database:
//   INTEGRATION_DATABASE_URL=postgresql://user:pass@localhost:5432/avora_test npx vitest run booking-create.integration
// They create and delete their own rows and refuse to run against anything that isn't localhost.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { createBookingRecord } from "./booking-create";

const url = process.env.INTEGRATION_DATABASE_URL;
const safe = !!url && /@(localhost|127\.0\.0\.1)[:/]/.test(url);
if (url && !safe) throw new Error("INTEGRATION_DATABASE_URL must point at localhost.");

const WORKERS = 16;
const tag = `it${Date.now()}`;
const future = new Date(Date.now() + 60 * 86400000);
future.setUTCHours(0, 0, 0, 0);

describe.skipIf(!safe)("concurrent bookings on a real database", () => {
  // One client (one connection) per simulated request, so transactions truly overlap.
  const clients: PrismaClient[] = [];
  let admin: PrismaClient;
  const customerIds: string[] = [];

  beforeAll(async () => {
    for (let i = 0; i < WORKERS; i++) clients.push(new PrismaClient({ adapter: new PrismaPg({ connectionString: url!, max: 1 }) }));
    admin = clients[0];
    for (let i = 0; i < WORKERS; i++) customerIds.push((await admin.customer.create({ data: { name: `${tag} c${i}`, email: `${tag}-${i}@test.local` } })).id);
  });

  afterAll(async () => {
    await admin.booking.deleteMany({ where: { customerId: { in: customerIds } } });
    await admin.departure.deleteMany({ where: { packageSlug: tag } });
    await admin.coupon.deleteMany({ where: { code: { startsWith: tag.toUpperCase() } } });
    await admin.customer.deleteMany({ where: { id: { in: customerIds } } });
    await Promise.all(clients.map((c) => c.$disconnect()));
  });

  const book = (i: number, depId: string, extra: object = {}) =>
    clients[i].$transaction((tx) => createBookingRecord(tx, { packageSlug: tag, basePriceInr: 50000, departureId: depId, adults: 1, children: 0, ...extra }, customerIds[i], "it-user")).then(
      (b) => ({ ok: true as const, b }),
      (e: Error) => ({ ok: false as const, error: e.message }),
    );

  it("never oversells a departure: 16 simultaneous bookings for 5 seats gives exactly 5", async () => {
    const dep = await admin.departure.create({ data: { packageSlug: tag, date: future, seats: 5, priceInr: null } });
    const results = await Promise.all(Array.from({ length: WORKERS }, (_, i) => book(i, dep.id)));
    const won = results.filter((r) => r.ok);
    expect(won).toHaveLength(5);
    expect(results.filter((r) => !r.ok).every((r) => !r.ok && /seat/i.test(r.error))).toBe(true);
    const used = await admin.booking.aggregate({ _sum: { adults: true }, where: { departureId: dep.id } });
    expect(used._sum.adults).toBe(5);
  }, 60000);

  it("gives every booking a unique number under concurrency", async () => {
    const dep = await admin.departure.create({ data: { packageSlug: tag, date: new Date(future.getTime() + 86400000), seats: null, priceInr: null } });
    const results = await Promise.all(Array.from({ length: WORKERS }, (_, i) => book(i, dep.id)));
    const numbers = results.flatMap((r) => (r.ok ? [r.b.number] : []));
    expect(numbers).toHaveLength(WORKERS);
    expect(new Set(numbers).size).toBe(WORKERS);
  }, 60000);

  it("redeems a single-use coupon exactly once", async () => {
    const code = `${tag.toUpperCase()}ONE`;
    await admin.coupon.create({ data: { code, percentOff: 10, usageLimit: 1 } });
    const dep = await admin.departure.create({ data: { packageSlug: tag, date: new Date(future.getTime() + 2 * 86400000), seats: null, priceInr: null } });
    const results = await Promise.all(Array.from({ length: WORKERS }, (_, i) => book(i, dep.id, { couponCode: code })));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await admin.coupon.findUnique({ where: { code } }))?.usedCount).toBe(1);
  }, 60000);
});
