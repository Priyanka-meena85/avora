import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { getCatalog } from "@/lib/catalog";
import { Card, Empty, PageHeader, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  const { getPackageBySlug } = await getCatalog();
  await requireStaffPage("customers", "view");
  const [reviews, agg] = await Promise.all([
    prisma.review.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { booking: { select: { id: true, number: true, packageSlug: true } }, customer: { select: { name: true } } } }),
    prisma.review.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reviews" description={agg._count._all ? `${agg._count._all} review(s), average ${agg._avg.rating?.toFixed(1)} / 5` : "Customer feedback after completed trips."} />
      {reviews.length === 0 ? <Empty>No reviews yet.</Empty> : (
        <div className="flex flex-col gap-3">
          {reviews.map((r) => (
            <Card key={r.id}>
              <p className="text-sm"><span className="text-gold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <strong>{r.customer.name}</strong> · <Link href={`/admin/bookings/${r.booking.id}`} className="font-medium text-forest hover:underline">{r.booking.number}</Link> · {getPackageBySlug(r.booking.packageSlug)?.title ?? r.booking.packageSlug} <span className="text-charcoal/70">· {fmtDate(r.createdAt)}</span></p>
              {r.comment && <p className="mt-2 text-sm text-charcoal/70">{r.comment}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
