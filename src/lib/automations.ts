import { sendEmail } from "@/lib/email";
import { notifyRoles, notifyUsers } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { sendTripReminderWhatsApp } from "@/lib/whatsapp";
import { getCatalog } from "@/lib/catalog";

const DAY = 86400000;
const esc = (s: string) => s.replace(/[<>&"]/g, "");

export interface AutomationReport {
  expiredQuotations: number;
  tripReminders: number;
  overdueFollowUps: number;
  visaExpiries: number;
}

/** Everything the daily job does. Each step is isolated so one failure doesn't stop the rest. */
export async function runDailyAutomations(now = new Date()): Promise<AutomationReport> {
  const { getPackageBySlug } = await getCatalog();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const report: AutomationReport = { expiredQuotations: 0, tripReminders: 0, overdueFollowUps: 0, visaExpiries: 0 };

  // 1. Quotations past their valid-until date can no longer be accepted.
  try {
    report.expiredQuotations = (await prisma.quotation.updateMany({ where: { status: "sent", validUntil: { lt: today } }, data: { status: "expired" } })).count;
  } catch (e) {
    console.error("[automations] expire quotations:", e);
  }

  // 2. Remind customers three days before departure (once per trip).
  try {
    const trips = await prisma.trip.findMany({
      where: { status: "upcoming", reminderSentAt: null, startDate: { gte: today, lte: new Date(today.getTime() + 3 * DAY) }, booking: { status: "confirmed" } },
      include: { booking: { include: { customer: true } } },
      take: 200,
    });
    for (const t of trips) {
      const c = t.booking.customer;
      const title = getPackageBySlug(t.booking.packageSlug)?.title ?? "your trip";
      const date = t.startDate.toISOString().slice(0, 10);
      // Claim first: if two runs overlap, only one gets to send.
      const claim = await prisma.trip.updateMany({ where: { id: t.id, reminderSentAt: null }, data: { reminderSentAt: new Date() } });
      if (claim.count === 0) continue;
      if (c.email) await sendEmail({ to: c.email, subject: `Your trip starts on ${date}`, html: `<p>Hello ${esc(c.name)},</p><p>A quick reminder that <strong>${esc(title)}</strong> (booking ${t.booking.number}) begins on ${date}. Please keep your travel documents ready. Reply to this email if you need anything.</p>` }).catch((e) => console.error("[automations] reminder email:", e));
      if (c.phone) await sendTripReminderWhatsApp(c.phone, [c.name, title, date]).catch((e) => console.error("[automations] whatsapp:", e));
      if (t.coordinatorId) await notifyUsers([t.coordinatorId], `Trip ${t.booking.number} departs on ${date}`, `/admin/trips/${t.id}`);
      report.tripReminders++;
    }
  } catch (e) {
    console.error("[automations] trip reminders:", e);
  }

  // 3. Overdue lead follow-ups go to the assignee (or the sales team if unassigned); no duplicates while unread.
  try {
    const leads = await prisma.enquiry.findMany({ where: { followUpDate: { lt: today }, status: { in: ["new", "contacted", "quoted"] } }, take: 200 });
    for (const l of leads) {
      const message = `Follow-up overdue: ${l.name}`;
      const href = "/admin/leads";
      if (l.assignedToId) {
        if (await prisma.notification.findFirst({ where: { userId: l.assignedToId, message, readAt: null } })) continue;
        await notifyUsers([l.assignedToId], message, href);
      } else {
        await notifyRoles(["sales", "super_admin"], message, href);
      }
      report.overdueFollowUps++;
    }
  } catch (e) {
    console.error("[automations] follow-ups:", e);
  }

  // 4. Approved visas expiring within 30 days (once per expiry date).
  try {
    const visas = await prisma.visaApplication.findMany({ where: { status: "approved", expiryNotifiedAt: null, expiryDate: { gte: today, lte: new Date(today.getTime() + 30 * DAY) } }, include: { customer: { select: { name: true } } }, take: 200 });
    for (const v of visas) {
      const msg = `${v.customer.name}'s ${v.country} visa expires on ${v.expiryDate!.toISOString().slice(0, 10)}`;
      if (v.assignedToId) await notifyUsers([v.assignedToId], msg, `/admin/visa/${v.id}`);
      else await notifyRoles(["tour_manager", "super_admin"], msg, `/admin/visa/${v.id}`);
      await prisma.visaApplication.update({ where: { id: v.id }, data: { expiryNotifiedAt: new Date() } });
      report.visaExpiries++;
    }
  } catch (e) {
    console.error("[automations] visa expiry:", e);
  }
  return report;
}
