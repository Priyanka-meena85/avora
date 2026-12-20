import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { financialSnapshot, monthlySeries } from "@/lib/reports";
import { Card, PageHeader, fmtDateTime, inr } from "@/components/admin/ui";

export default async function AdminDashboard() {
  const staff = await requireStaffPage("dashboard", "view");
  const showFinance = can(staff.role, "payments", "view");
  const showTrips = can(staff.role, "trips", "view");

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [leads, newLeads, won, overdue, customers, pending, confirmed, upTrips, liveTrips, doneTrips, fin, series, activity] = await Promise.all([
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "new" } }),
    prisma.enquiry.count({ where: { status: "won" } }),
    prisma.enquiry.count({ where: { followUpDate: { lt: today }, status: { in: ["new", "contacted", "quoted"] } } }),
    prisma.customer.count({ where: { deletedAt: null } }),
    prisma.booking.count({ where: { deletedAt: null, status: "pending" } }),
    prisma.booking.count({ where: { deletedAt: null, status: "confirmed" } }),
    showTrips ? prisma.trip.count({ where: { status: "upcoming" } }) : 0,
    showTrips ? prisma.trip.count({ where: { status: "ongoing" } }) : 0,
    showTrips ? prisma.trip.count({ where: { status: "completed" } }) : 0,
    showFinance ? financialSnapshot() : null,
    showFinance ? monthlySeries(6) : [],
    can(staff.role, "audit", "view") ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }) : [],
  ]);

  const cards: [string, string | number][] = [
    ["Total leads", leads],
    ["New leads", newLeads],
    ["Follow-ups overdue", overdue],
    ["Conversion rate", `${leads ? Math.round((won / leads) * 100) : 0}%`],
    ["Customers", customers],
    ["Pending bookings", pending],
    ["Confirmed bookings", confirmed],
    ...(showTrips ? ([["Upcoming trips", upTrips], ["Active trips", liveTrips], ["Completed trips", doneTrips]] as [string, number][]) : []),
    ...(fin ? ([["Net revenue", inr(fin.revenue)], ["Pending payments", inr(fin.pendingPayments)], ["Expenses", inr(fin.expenses)], ["Net profit", inr(fin.netProfit)]] as [string, string][]) : []),
  ];
  const maxRev = Math.max(1, ...series.map((s) => s.revenue));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Dashboard" description={`Welcome back, ${staff.name.split(" ")[0]}. All figures come from live records.`} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-sm border border-charcoal/10 bg-white p-5">
            <div className="text-xs uppercase tracking-wide text-charcoal/70">{label}</div>
            <div className="mt-2 font-display text-2xl font-semibold text-forest">{value}</div>
          </div>
        ))}
      </div>
      {series.length > 0 && (
        <Card title="Monthly revenue (last 6 months)">
          <div className="flex h-36 items-end gap-3">
            {series.map((s) => (
              <div key={s.month} className="flex flex-1 flex-col items-center gap-1" title={`${s.month}: ${inr(s.revenue)}`}>
                <div className="w-full rounded-sm bg-forest" style={{ height: `${Math.max(2, (Math.max(0, s.revenue) / maxRev) * 100)}%` }} />
                <span className="text-[10px] text-charcoal/70">{s.month.slice(5)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
      {activity.length > 0 && (
        <Card title="Recent activity">
          <ul className="divide-y divide-charcoal/5 text-sm">
            {activity.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-2"><span><strong>{a.action}</strong> <span className="text-charcoal/70">by {a.userEmail}</span></span><span className="text-charcoal/70">{fmtDateTime(a.createdAt)}</span></li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
