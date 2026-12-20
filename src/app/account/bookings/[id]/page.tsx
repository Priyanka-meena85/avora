import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortal } from "@/lib/customer-portal";
import { getCatalog } from "@/lib/catalog";
import { advanceRequired, daysUntil, refundPercentByPolicy } from "@/lib/business";
import { bookingPaymentSummary } from "@/lib/payments";
import { razorpayConfigured } from "@/lib/razorpay";
import { prisma } from "@/lib/prisma";
import type { TripDay } from "@/app/admin/trips/actions";
import ActionForm from "@/components/admin/ActionForm";
import PayButton from "@/components/account/PayButton";
import { Badge, Card, fmtDate, fmtDateTime, inr, inputCls, labelCls } from "@/components/admin/ui";
import { addMyPassenger, removeMyPassenger, requestCancellation, submitReview } from "../../actions";

export const metadata: Metadata = { title: "Booking" };

export default async function MyBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { getPackageBySlug } = await getCatalog();
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  const { id } = await params;
  // Ownership: the booking is looked up by BOTH id and the signed-in customer.
  const booking = await prisma.booking.findFirst({
    where: { id, customerId: portal.customer.id, deletedAt: null },
    include: { passengers: { orderBy: { createdAt: "asc" } }, payments: { orderBy: { createdAt: "desc" } }, invoices: true, trip: true, review: true },
  });
  if (!booking) notFound();

  const pkg = getPackageBySlug(booking.packageSlug);
  const sum = await bookingPaymentSummary(booking.id, booking.totalInr);
  const advance = advanceRequired(booking.totalInr);
  const active = booking.status === "pending" || booking.status === "confirmed";
  const pax = booking.adults + booking.children;
  const days = daysUntil(booking.travelDate);
  const policyPct = refundPercentByPolicy(days);
  const itinerary = booking.trip ? (booking.trip.days as unknown as TripDay[]) : null;
  const gateway = razorpayConfigured();
  const needAdvance = booking.status === "pending" ? Math.max(0, advance - sum.net) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-forest">{pkg?.title ?? booking.packageSlug}</h2>
          <p className="text-sm text-charcoal/60">{booking.number} · {fmtDate(booking.travelDate)} · {booking.adults} adult(s){booking.children ? `, ${booking.children} child(ren)` : ""}</p>
        </div>
        <Badge value={booking.status} />
      </div>

      <Card title="Payment">
        <dl className="grid gap-2 text-sm sm:grid-cols-3">
          <div><dt className="text-charcoal/50">Trip total</dt><dd className="font-semibold">{inr(booking.totalInr)}</dd></div>
          <div><dt className="text-charcoal/50">Paid</dt><dd className="font-semibold">{inr(sum.net)}</dd></div>
          <div><dt className="text-charcoal/50">Balance due</dt><dd className="font-semibold">{inr(sum.due)}</dd></div>
        </dl>
        {booking.status === "pending" && needAdvance > 0 && <p className="mt-3 rounded-sm bg-sage/40 p-3 text-sm">Pay the {inr(advance)} advance (25%) to confirm your booking.</p>}
        {active && sum.due > 0 && (
          <div className="mt-4 border-t border-charcoal/10 pt-4">
            {gateway ? (
              <PayButton bookingId={booking.id} due={sum.due} advance={needAdvance || sum.due} customerName={portal.customer.name} customerEmail={portal.user.email} />
            ) : (
              <p className="text-sm text-charcoal/70">Online payment isn&rsquo;t switched on yet. <Link href="/contact" className="font-semibold text-forest hover:underline">Contact us</Link> with your booking number {booking.number} and we&rsquo;ll share bank/UPI details.</p>
            )}
          </div>
        )}
        {booking.payments.length > 0 && (
          <ul className="mt-4 divide-y divide-charcoal/5 border-t border-charcoal/10 text-sm">
            {booking.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <span>{inr(p.amountInr)} <span className="text-charcoal/50">· {p.method.replace("_", " ")} · {fmtDateTime(p.createdAt)}</span></span>
                <Badge value={p.status} />
              </li>
            ))}
          </ul>
        )}
        {booking.invoices.map((i) => (
          <Link key={i.id} href={`/account/bookings/${booking.id}/invoice`} className="mt-3 inline-block text-sm font-semibold text-forest hover:underline">View invoice {i.number} →</Link>
        ))}
      </Card>

      <Card title={`Travellers (${booking.passengers.length}/${pax})`}>
        {booking.passengers.length === 0 && <p className="text-sm text-charcoal/60">Please add each traveller&rsquo;s details as they appear on their passport.</p>}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {booking.passengers.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2">
              <span>{p.name}{p.age !== null ? `, ${p.age}` : ""} <span className="text-charcoal/50">· passport {p.passportNumber ?? "—"}</span></span>
              {active && <ActionForm action={removeMyPassenger} submitLabel="Remove" confirm="Remove this traveller?" buttonClassName="text-xs font-medium text-red-600 hover:underline"><input type="hidden" name="id" value={p.id} /></ActionForm>}
            </li>
          ))}
        </ul>
        {active && booking.passengers.length < pax && (
          <ActionForm action={addMyPassenger} submitLabel="Add traveller" className="mt-4 grid gap-3 sm:grid-cols-4">
            <input type="hidden" name="bookingId" value={booking.id} />
            <label className={`${labelCls} sm:col-span-2`}>Full name<input name="name" required className={inputCls} /></label>
            <label className={labelCls}>Age<input name="age" type="number" min={0} max={120} className={inputCls} /></label>
            <label className={labelCls}>Passport no.<input name="passportNumber" autoComplete="off" className={inputCls} /></label>
          </ActionForm>
        )}
      </Card>

      <Card title="Itinerary">
        {itinerary ? (
          <ol className="flex flex-col gap-3 text-sm">
            {itinerary.map((d, i) => (
              <li key={i}>
                <p className="font-semibold text-forest">Day {i + 1}: {d.title || "—"}</p>
                {d.details && <p className="text-charcoal/70">{d.details}</p>}
                {(d.hotel || d.transport) && <p className="text-xs text-charcoal/50">{[d.hotel && `Stay: ${d.hotel}`, d.transport && `Transport: ${d.transport}`].filter(Boolean).join(" · ")}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-charcoal/60">Your detailed day-by-day itinerary will appear here once our team has finalised it.</p>
        )}
      </Card>

      {active && (
        <Card title="Need to cancel?">
          {booking.cancelRequestedAt ? (
            <p className="text-sm text-charcoal/70">You asked us to cancel on {fmtDate(booking.cancelRequestedAt)}. Our team will confirm it and any refund shortly.</p>
          ) : (
            <>
              <p className="mb-3 text-sm text-charcoal/60">Under our policy, cancelling {days} days before departure is {policyPct}% refundable. Final amounts are confirmed by our team.</p>
              <ActionForm action={requestCancellation} submitLabel="Request cancellation" confirm="Send a cancellation request for this booking?" className="flex flex-wrap items-end gap-3" buttonClassName="rounded-sm border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                <input type="hidden" name="bookingId" value={booking.id} />
                <label className={`${labelCls} min-w-64 flex-1`}>Reason<input name="reason" required className={inputCls} /></label>
              </ActionForm>
            </>
          )}
        </Card>
      )}

      {booking.status === "completed" && (
        <Card title="Your feedback">
          {booking.review ? (
            <p className="text-sm text-charcoal/70">You rated this trip {"★".repeat(booking.review.rating)}{"☆".repeat(5 - booking.review.rating)}. Thank you!</p>
          ) : (
            <ActionForm action={submitReview} submitLabel="Submit review" className="flex flex-col gap-3">
              <input type="hidden" name="bookingId" value={booking.id} />
              <label className={labelCls}>Rating
                <select name="rating" defaultValue="5" className={`${inputCls} w-40`}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}</select>
              </label>
              <label className={labelCls}>Comments<textarea name="comment" rows={3} maxLength={1000} className={inputCls} /></label>
            </ActionForm>
          )}
        </Card>
      )}
    </div>
  );
}
