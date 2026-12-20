import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";

export default async function AdminDashboard() {
  const staff = await requireStaffPage("dashboard", "view");

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [total, newLeads, monthLeads, won, overdue, upcoming, subscribers, byStatus] = await Promise.all([
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "new" } }),
    prisma.enquiry.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.enquiry.count({ where: { status: "won" } }),
    prisma.enquiry.count({
      where: { followUpDate: { lt: today }, status: { in: ["new", "contacted", "quoted"] } },
    }),
    prisma.departure.count({ where: { date: { gte: today } } }),
    prisma.newsletterSubscriber.count(),
    prisma.enquiry.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const conversion = total ? Math.round((won / total) * 100) : 0;
  const cards = [
    { label: "Total leads", value: total },
    { label: "New (uncontacted)", value: newLeads },
    { label: "Leads this month", value: monthLeads },
    { label: "Follow-ups overdue", value: overdue },
    { label: "Conversion rate", value: `${conversion}%` },
    { label: "Upcoming departures", value: upcoming },
    { label: "Newsletter subscribers", value: subscribers },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">Dashboard</h1>
        <p className="mt-2 text-sm text-charcoal/60">Welcome back, {staff.name.split(" ")[0]}.</p>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-sm border border-charcoal/10 bg-white p-5">
            <div className="text-xs uppercase tracking-wide text-charcoal/50">{c.label}</div>
            <div className="mt-2 font-display text-3xl font-semibold text-forest">{c.value}</div>
          </div>
        ))}
      </div>
      <section className="rounded-sm border border-charcoal/10 bg-white p-5">
        <h2 className="mb-3 font-display text-lg font-semibold text-forest">Lead pipeline</h2>
        <ul className="flex flex-wrap gap-3 text-sm">
          {(["new", "contacted", "quoted", "won", "lost"] as const).map((s) => (
            <li key={s} className="rounded-sm bg-ivory px-4 py-2">
              <span className="capitalize">{s}</span>:{" "}
              <strong>{byStatus.find((b) => b.status === s)?._count._all ?? 0}</strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
