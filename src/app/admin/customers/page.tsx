import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import CustomerForm from "@/components/admin/CustomerForm";
import { Card, Empty, PageHeader, Pagination, btnGhostCls, fmtDate, inputCls, parsePage } from "@/components/admin/ui";
import { createCustomer } from "./actions";

export const metadata: Metadata = { title: "Customers" };
const PAGE_SIZE = 20;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const staff = await requireStaffPage("customers", "view");
  const canManage = can(staff.role, "customers", "manage");
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const page = parsePage(sp.page);

  const where = {
    deletedAt: null,
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { phone: { contains: q } }] }
      : {}),
  };
  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { bookings: true } } },
    }),
    prisma.customer.count({ where }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Customers" description="Everyone you quote or book for." />
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, email or phone" className={`${inputCls} max-w-sm`} />
        <button className={btnGhostCls}>Search</button>
      </form>
      {canManage && (
        <details className="rounded-sm border border-charcoal/10 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-forest">+ Add customer</summary>
          <div className="mt-4">
            <CustomerForm action={createCustomer} submitLabel="Create customer" />
          </div>
        </details>
      )}
      {customers.length === 0 ? (
        <Empty>No customers found.</Empty>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/50">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Bookings</th>
                <th className="px-4 py-3">Added</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-b border-charcoal/5">
                  <td className="px-4 py-3">
                    <Link href={`/admin/customers/${c.id}`} className="font-medium text-forest hover:underline">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-charcoal/70">{[c.email, c.phone].filter(Boolean).join(" · ")}</td>
                  <td className="px-4 py-3">{c._count.bookings}</td>
                  <td className="px-4 py-3 text-charcoal/60">{fmtDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{ q }} />
    </div>
  );
}
