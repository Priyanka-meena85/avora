import Link from "next/link";
import { ensureReferralCode, getPortal } from "@/lib/customer-portal";
import { getCatalog } from "@/lib/catalog";
import { paymentSummary } from "@/lib/business";
import { prisma } from "@/lib/prisma";
import { Badge, Card, fmtDate, inr } from "@/components/admin/ui";

export default async function AccountHome() {
  const { getPackageBySlug } = await getCatalog();
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  const cid = portal.customer.id;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [referralCode, rewards] = await Promise.all([ensureReferralCode(portal.customer.id), prisma.referralReward.findMany({ where: { referrerId: portal.customer.id }, orderBy: { createdAt: "desc" }, take: 20 })]);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const [bookings, quotes, saved] = await Promise.all([
    prisma.booking.findMany({
      where: { customerId: cid, deletedAt: null, status: { in: ["pending", "confirmed"] } },
      orderBy: { travelDate: "asc" },
      include: { payments: { where: { status: "verified" }, select: { amountInr: true } }, refunds: { where: { status: "processed" }, select: { amountInr: true } } },
    }),
    prisma.quotation.count({ where: { customerId: cid, deletedAt: null, status: "sent", validUntil: { gte: today } } }),
    prisma.savedPackage.count({ where: { customerId: cid } }),
  ]);
  const withDue = bookings.map((b) => ({ b, ...paymentSummary(b.totalInr, b.payments.reduce((s, p) => s + p.amountInr, 0), b.refunds.reduce((s, r) => s + r.amountInr, 0)) }));
  const totalDue = withDue.reduce((s, x) => s + x.due, 0);
  const next = withDue.find((x) => x.b.travelDate >= today);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><div className="text-xs uppercase tracking-wide text-charcoal/70">Active bookings</div><div className="mt-1 font-display text-3xl font-semibold text-forest">{bookings.length}</div></Card>
        <Card><div className="text-xs uppercase tracking-wide text-charcoal/70">Balance due</div><div className="mt-1 font-display text-3xl font-semibold text-forest">{inr(totalDue)}</div></Card>
        <Card><div className="text-xs uppercase tracking-wide text-charcoal/70">Quotes awaiting you</div><div className="mt-1 font-display text-3xl font-semibold text-forest">{quotes}</div></Card>
      </div>
      {next ? (
        <Card title="Your next trip">
          <p className="font-medium">{getPackageBySlug(next.b.packageSlug)?.title ?? next.b.packageSlug}</p>
          <p className="text-sm text-charcoal/70">{fmtDate(next.b.travelDate)} · {next.b.number} <Badge value={next.b.status} /></p>
          <Link href={`/account/bookings/${next.b.id}`} className="mt-3 inline-block text-sm font-semibold text-forest hover:underline">View booking{next.due > 0 ? " & pay" : ""} →</Link>
        </Card>
      ) : (
        <Card title="No upcoming trips"><p className="text-sm text-charcoal/70">Ready for the next adventure? <Link href="/explore-tours" className="font-semibold text-forest hover:underline">Browse tours</Link> or <Link href="/custom-trip-planner" className="font-semibold text-forest hover:underline">plan a custom trip</Link>.</p></Card>
      )}
      <Card title="Refer a friend">
        <p className="text-sm text-charcoal/70">Share your link. Your friend gets ₹300 off their first booking, and when it is confirmed you get a ₹500 coupon valid for 180 days.</p>
        <p className="mt-2 break-all rounded-sm bg-ivory px-3 py-2 font-mono text-xs">{site}/explore-tours?ref={referralCode}</p>
        {rewards.length > 0 && (
          <ul className="mt-3 text-sm">{rewards.map((r) => <li key={r.id}>{r.status === "earned" ? <>Reward earned — coupon <strong className="font-mono">{r.couponCode}</strong> (₹{r.amountInr} off)</> : "Reward pending your friend's booking confirmation"}</li>)}</ul>
        )}
      </Card>
      <p className="text-sm text-charcoal/70">You have {saved} saved package{saved === 1 ? "" : "s"}. Questions? <Link href="/contact" className="font-semibold text-forest hover:underline">Contact our travel designers</Link>.</p>
    </div>
  );
}
