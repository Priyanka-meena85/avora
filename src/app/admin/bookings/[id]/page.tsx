import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { advanceRequired, daysUntil, maxRefundable, refundPercentByPolicy } from "@/lib/business";
import { getCatalog } from "@/lib/catalog";
import { bookingPaymentSummary } from "@/lib/payments";
import ActionForm from "@/components/admin/ActionForm";
import PaymentForm from "@/components/admin/PaymentForm";
import { Badge, Card, PageHeader, btnGhostCls, fmtDate, fmtDateTime, inr, inputCls, labelCls } from "@/components/admin/ui";
import { addPassenger, removePassenger, setBookingStatus } from "../actions";
import { decideRefund, generateInvoice, requestRefund } from "../../payments/actions";

export const metadata: Metadata = { title: "Booking" };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { getPackageBySlug } = await getCatalog();
  const staff = await requireStaffPage("bookings", "view");
  const canBook = can(staff.role, "bookings", "manage");
  const canPay = can(staff.role, "payments", "manage");
  const canRefundRequest = canPay || canBook;
  const { id } = await params;

  const booking = await prisma.booking.findFirst({
    where: { id, deletedAt: null },
    include: {
      customer: true,
      passengers: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "asc" }, include: { refunds: true } },
      refunds: { orderBy: { createdAt: "desc" } },
      invoices: true,
      trip: true,
    },
  });
  if (!booking) notFound();

  const pkg = getPackageBySlug(booking.packageSlug);
  const sum = await bookingPaymentSummary(booking.id, booking.totalInr);
  const advance = advanceRequired(booking.totalInr);
  const active = booking.status === "pending" || booking.status === "confirmed";
  const days = daysUntil(booking.travelDate);
  const policyPct = refundPercentByPolicy(days);
  const policyRefund = Math.floor((sum.net * policyPct) / 100);
  const pax = booking.adults + booking.children;
  const canSeePassports = can(staff.role, "bookings", "manage") || can(staff.role, "payments", "manage");
  const mask = (v: string | null) => (v ? (canSeePassports ? v : `••••${v.slice(-3)}`) : "—");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={booking.number} description={pkg?.title ?? booking.packageSlug} actions={<Badge value={booking.status} />} />

      {booking.cancelRequestedAt && active && (
        <div className="rounded-sm border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Customer requested cancellation</strong> on {fmtDate(booking.cancelRequestedAt)}: {booking.cancelRequestReason}. Review the refund policy below, then cancel the booking and process any refund.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Summary" className="lg:col-span-2">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-charcoal/50">Customer</dt><dd><Link href={`/admin/customers/${booking.customer.id}`} className="font-medium text-forest hover:underline">{booking.customer.name}</Link></dd></div>
            <div><dt className="text-charcoal/50">Travel date</dt><dd>{fmtDate(booking.travelDate)} ({days >= 0 ? `in ${days} days` : `${-days} days ago`})</dd></div>
            <div><dt className="text-charcoal/50">Travellers</dt><dd>{booking.adults} adult(s), {booking.children} child(ren)</dd></div>
            <div><dt className="text-charcoal/50">Total</dt><dd className="font-semibold">{inr(booking.totalInr)}{booking.discountInr > 0 && <span className="ml-2 text-xs font-normal text-charcoal/50">(coupon {booking.couponCode}: −{inr(booking.discountInr)})</span>}</dd></div>
            {booking.cancelReason && <div className="sm:col-span-2"><dt className="text-charcoal/50">Cancelled</dt><dd>{booking.cancelReason}</dd></div>}
          </dl>
        </Card>
        <Card title="Payment status">
          <p className="text-sm">Paid (net): <strong>{inr(sum.net)}</strong></p>
          <p className="text-sm">Balance due: <strong>{inr(sum.due)}</strong></p>
          <p className="mt-1 text-sm">State: <Badge value={sum.state === "paid" ? "completed" : sum.state === "partial" ? "pending" : "draft"} /> <span className="capitalize">{sum.state}</span></p>
          <p className="mt-2 text-xs text-charcoal/50">Advance to confirm (25%): {inr(advance)}</p>
        </Card>
      </div>

      {canBook && active && (
        <Card title="Booking actions">
          <div className="flex flex-wrap items-start gap-3">
            {booking.status === "pending" && (
              <ActionForm action={setBookingStatus} submitLabel="Confirm booking" buttonClassName={btnGhostCls}>
                <input type="hidden" name="id" value={booking.id} /><input type="hidden" name="to" value="confirmed" />
              </ActionForm>
            )}
            {booking.status === "confirmed" && booking.travelDate <= new Date() && (
              <ActionForm action={setBookingStatus} submitLabel="Mark completed" buttonClassName={btnGhostCls}>
                <input type="hidden" name="id" value={booking.id} /><input type="hidden" name="to" value="completed" />
              </ActionForm>
            )}
            <ActionForm action={setBookingStatus} submitLabel="Cancel booking" confirm="Cancel this booking? This can't be undone." buttonClassName="rounded-sm border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50" className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={booking.id} /><input type="hidden" name="to" value="cancelled" />
              <input name="reason" required placeholder="Cancellation reason" className={`${inputCls} w-64`} />
            </ActionForm>
          </div>
          {booking.status === "pending" && <p className="mt-3 text-xs text-charcoal/50">Confirmation needs verified payments of at least {inr(advance)}.</p>}
          {booking.status === "cancelled" ? null : <p className="mt-1 text-xs text-charcoal/50">Cancellation policy at {days} days out: {policyPct}% refundable, about {inr(policyRefund)} of net paid.</p>}
        </Card>
      )}

      <Card title={`Passengers (${booking.passengers.length}/${pax})`}>
        {booking.passengers.length === 0 && <p className="text-sm text-charcoal/50">No passenger details yet.</p>}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {booking.passengers.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2">
              <span>{p.name}{p.age !== null ? `, ${p.age}` : ""} <span className="text-charcoal/50">· passport {mask(p.passportNumber)}</span></span>
              {canBook && active && (
                <ActionForm action={removePassenger} submitLabel="Remove" confirm="Remove this passenger?" buttonClassName="text-xs font-medium text-red-600 hover:underline">
                  <input type="hidden" name="id" value={p.id} />
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
        {canBook && active && booking.passengers.length < pax && (
          <ActionForm action={addPassenger} submitLabel="Add passenger" className="mt-4 grid gap-3 sm:grid-cols-4">
            <input type="hidden" name="bookingId" value={booking.id} />
            <label className={`${labelCls} sm:col-span-2`}>Name<input name="name" required className={inputCls} /></label>
            <label className={labelCls}>Age<input name="age" type="number" min={0} max={120} className={inputCls} /></label>
            <label className={labelCls}>Passport no.<input name="passportNumber" className={inputCls} autoComplete="off" /></label>
          </ActionForm>
        )}
      </Card>

      <Card title="Payments">
        {booking.payments.length === 0 && <p className="text-sm text-charcoal/50">No payments yet.</p>}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {booking.payments.map((p) => {
            const activeRefunds = p.refunds.filter((r) => r.status !== "rejected").reduce((s, r) => s + r.amountInr, 0);
            const max = maxRefundable(p.amountInr, activeRefunds);
            return (
              <li key={p.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><strong>{inr(p.amountInr)}</strong> <span className="text-charcoal/50">· {p.method.replace("_", " ")}{p.reference ? ` · ${p.reference}` : ""} · {fmtDateTime(p.createdAt)}</span></span>
                  <Badge value={p.status} />
                </div>
                {canRefundRequest && p.status === "verified" && max > 0 && booking.status !== "completed" && (
                  <ActionForm action={requestRefund} submitLabel="Request refund" className="mt-2 flex flex-wrap items-end gap-2" buttonClassName={btnGhostCls}>
                    <input type="hidden" name="paymentId" value={p.id} />
                    <label className={labelCls}>Amount (max {inr(max)})<input name="amountInr" type="number" min={1} max={max} required className={`${inputCls} w-36`} /></label>
                    <label className={labelCls}>Reason<input name="reason" required className={`${inputCls} w-64`} /></label>
                  </ActionForm>
                )}
              </li>
            );
          })}
        </ul>
        {canPay && booking.status !== "cancelled" && sum.due > 0 && (
          <div className="mt-4 border-t border-charcoal/10 pt-4"><PaymentForm bookingId={booking.id} due={sum.due} /></div>
        )}
      </Card>

      {booking.refunds.length > 0 && (
        <Card title="Refunds">
          <ul className="divide-y divide-charcoal/5 text-sm">
            {booking.refunds.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><strong>{inr(r.amountInr)}</strong> <span className="text-charcoal/50">· {r.reason}</span></span>
                <span className="flex items-center gap-2">
                  <Badge value={r.status} />
                  {canPay && (r.status === "requested" ? [["approved", "Approve"], ["rejected", "Reject"]] : r.status === "approved" ? [["processed", "Mark processed"]] : []).map(([to, label]) => (
                    <ActionForm key={to} action={decideRefund} submitLabel={label} buttonClassName="text-xs font-medium text-forest hover:underline">
                      <input type="hidden" name="id" value={r.id} /><input type="hidden" name="to" value={to} />
                    </ActionForm>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Invoice & trip">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          {booking.invoices.map((i) => <Link key={i.id} href={`/admin/invoices/${i.id}`} className="font-medium text-forest hover:underline">Invoice {i.number} →</Link>)}
          {booking.invoices.length === 0 && canPay && (booking.status === "confirmed" || booking.status === "completed") && (
            <ActionForm action={generateInvoice} submitLabel="Generate invoice" buttonClassName={btnGhostCls}><input type="hidden" name="bookingId" value={booking.id} /></ActionForm>
          )}
          {booking.invoices.length === 0 && booking.status === "pending" && <span className="text-charcoal/50">Invoices are issued once the booking is confirmed.</span>}
          {booking.trip ? <Link href={`/admin/trips/${booking.trip.id}`} className="font-medium text-forest hover:underline">Trip itinerary →</Link> : (
            can(staff.role, "trips", "manage") && booking.status === "confirmed" && <Link href={`/admin/trips/new?booking=${booking.id}`} className={btnGhostCls}>Create trip</Link>
          )}
        </div>
      </Card>
    </div>
  );
}
