import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { toIsoDate } from "@/lib/departures";
import { updateLead } from "./actions";
import Link from "next/link";
import ActionForm from "@/components/admin/ActionForm";
import { Pagination, parsePage } from "@/components/admin/ui";
import { convertLead } from "../customers/actions";

export const metadata: Metadata = { title: "Leads" };

const STATUSES = ["new", "contacted", "quoted", "won", "lost"] as const;

const fmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const staff = await requireStaffPage("leads", "view");
  const canManage = can(staff.role, "leads", "manage");
  const { status, q, page: pageParam } = await searchParams;
  const page = parsePage(pageParam);
  const PAGE_SIZE = 25;
  const statusFilter = STATUSES.find((s) => s === status);
  const query = q?.trim().slice(0, 100);

  const where: Prisma.EnquiryWhereInput = {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { email: { contains: query, mode: "insensitive" } },
                { phone: { contains: query } },
              ],
            }
          : {}),
        };

  const [enquiries, totalEnquiries, assignees, subscribers] = await Promise.all([
    prisma.enquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.enquiry.count({ where }),
    prisma.user.findMany({
      where: { isAdmin: true, role: { in: ["super_admin", "sales"] } },
      select: { id: true, name: true },
    }),
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">Leads</h1>
        <p className="mt-2 text-sm text-charcoal/60">
          Website enquiries, newest first.
        </p>
      </div>

      <form method="get" className="flex flex-wrap gap-2 text-sm">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search name, email or phone"
          className="min-w-64 rounded-sm border border-charcoal/15 bg-white px-3 py-2"
        />
        <select name="status" defaultValue={statusFilter ?? ""} className="rounded-sm border border-charcoal/15 bg-white px-3 py-2">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button className="rounded-sm border border-forest px-4 py-2 font-medium text-forest hover:bg-forest hover:text-white">
          Filter
        </button>
      </form>

      <div className="flex flex-col gap-4">
        {enquiries.length === 0 && (
          <p className="rounded-sm border border-charcoal/10 bg-white p-6 text-center text-sm text-charcoal/50">
            No enquiries found.
          </p>
        )}
        {enquiries.map((e) => (
          <article key={e.id} className="rounded-sm border border-charcoal/10 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-charcoal">{e.name}</h2>
                <p className="text-sm text-charcoal/60">
                  {e.email}
                  {e.phone ? ` · ${e.phone}` : ""}
                </p>
              </div>
              <span className="text-xs text-charcoal/50">
                {e.source === "contact" ? "Contact form" : "Trip planner"} · {fmt.format(e.createdAt)}
              </span>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm text-charcoal/75 sm:grid-cols-2">
              {e.destination && <div>Destination: {e.destination}</div>}
              {e.travelDates && <div>Dates: {e.travelDates}</div>}
              {e.travellers && <div>Travellers: {e.travellers}</div>}
              {e.budget && <div>Budget: {e.budget}</div>}
              {e.packageSlug && <div>Package: {e.packageSlug}</div>}
            </dl>
            {e.message && <p className="mt-3 text-sm text-charcoal/70">{e.message}</p>}
            {e.customerId ? (
              <p className="mt-3 text-sm">
                <Link href={`/admin/customers/${e.customerId}`} className="font-medium text-forest hover:underline">
                  View customer →
                </Link>
              </p>
            ) : (
              can(staff.role, "customers", "manage") && (
                <ActionForm action={convertLead} submitLabel="Convert to customer" className="mt-3" buttonClassName="rounded-sm border border-forest px-3 py-1.5 text-xs font-semibold text-forest hover:bg-forest hover:text-white">
                  <input type="hidden" name="enquiryId" value={e.id} />
                </ActionForm>
              )
            )}

            {canManage ? (
              <form action={updateLead} className="mt-4 grid gap-3 border-t border-charcoal/10 pt-4 text-sm sm:grid-cols-4">
                <input type="hidden" name="id" value={e.id} />
                <select name="status" defaultValue={e.status} className="rounded-sm border border-charcoal/15 px-3 py-2">
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select name="assignedToId" defaultValue={e.assignedToId ?? ""} className="rounded-sm border border-charcoal/15 px-3 py-2">
                  <option value="">Unassigned</option>
                  {assignees.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  name="followUpDate"
                  defaultValue={e.followUpDate ? toIsoDate(e.followUpDate) : ""}
                  className="rounded-sm border border-charcoal/15 px-3 py-2"
                />
                <button className="rounded-sm bg-forest px-4 py-2 font-semibold text-white hover:bg-forest-light">
                  Save
                </button>
                <textarea
                  name="internalNote"
                  defaultValue={e.internalNote ?? ""}
                  maxLength={2000}
                  placeholder="Internal note (never shown to the customer)"
                  className="min-h-16 rounded-sm border border-charcoal/15 px-3 py-2 sm:col-span-4"
                />
              </form>
            ) : (
              <p className="mt-3 border-t border-charcoal/10 pt-3 text-xs text-charcoal/50">
                Status: <strong>{e.status}</strong>
                {e.internalNote ? ` · ${e.internalNote}` : ""}
              </p>
            )}
          </article>
        ))}
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={totalEnquiries} params={{ status: statusFilter, q: query }} />

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-semibold text-forest">
          Newsletter subscribers ({subscribers.length})
        </h2>
        <ul className="max-h-64 divide-y divide-charcoal/5 overflow-y-auto rounded-sm border border-charcoal/10 bg-white text-sm">
          {subscribers.map((s) => (
            <li key={s.id} className="flex justify-between px-4 py-2">
              <span>{s.email}</span>
              <span className="text-charcoal/50">{fmt.format(s.createdAt)}</span>
            </li>
          ))}
          {subscribers.length === 0 && <li className="px-4 py-4 text-center text-charcoal/50">None yet.</li>}
        </ul>
      </section>
    </div>
  );
}
