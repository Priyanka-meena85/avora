import type { Metadata } from "next";
import Link from "next/link";
import { getPortal } from "@/lib/customer-portal";
import { getCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { Badge, Card, Empty, fmtDate, inr } from "@/components/admin/ui";

export const metadata: Metadata = { title: "My bookings" };

export default async function MyBookings() {
  const { getPackageBySlug } = await getCatalog();
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  const bookings = await prisma.booking.findMany({ where: { customerId: portal.customer.id, deletedAt: null }, orderBy: { travelDate: "desc" }, take: 100 });
  if (bookings.length === 0) return <Empty>No bookings yet. When you book a trip with us it will appear here.</Empty>;
  return (
    <Card className="p-0">
      <ul className="divide-y divide-charcoal/5">
        {bookings.map((b) => (
          <li key={b.id}>
            <Link href={`/account/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-ivory">
              <span>
                <span className="block font-medium text-forest">{getPackageBySlug(b.packageSlug)?.title ?? b.packageSlug}</span>
                <span className="text-sm text-charcoal/70">{b.number} · {fmtDate(b.travelDate)} · {b.adults + b.children} traveller(s)</span>
              </span>
              <span className="flex items-center gap-3 text-sm"><strong>{inr(b.totalInr)}</strong><Badge value={b.status} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
