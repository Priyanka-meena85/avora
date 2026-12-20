import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import CustomerForm from "@/components/admin/CustomerForm";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, PageHeader, fmtDate, inr } from "@/components/admin/ui";
import { deleteCustomer, updateCustomer } from "../actions";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaffPage("customers", "view");
  const canManage = can(staff.role, "customers", "manage");
  const { id } = await params;
  const customer = await prisma.customer.findFirst({
    where: { id, deletedAt: null },
    include: {
      bookings: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 20 },
      quotations: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!customer) notFound();
  const enquiries = await prisma.enquiry.findMany({ where: { customerId: id }, orderBy: { createdAt: "desc" }, take: 20 });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={customer.name} description={[customer.email, customer.phone].filter(Boolean).join(" · ")} />
      {canManage ? (
        <Card title="Profile">
          <CustomerForm action={updateCustomer} values={customer} submitLabel="Save changes" />
        </Card>
      ) : (
        <Card title="Profile">
          <p className="text-sm text-charcoal/70">{customer.address ?? "No address."}</p>
          <p className="mt-2 text-sm text-charcoal/70">{customer.notes}</p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Bookings">
          {customer.bookings.length === 0 && <p className="text-sm text-charcoal/70">None yet.</p>}
          <ul className="divide-y divide-charcoal/5 text-sm">
            {customer.bookings.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-2">
                <Link href={`/admin/bookings/${b.id}`} className="font-medium text-forest hover:underline">{b.number}</Link>
                <span className="text-charcoal/70">{fmtDate(b.travelDate)} · {inr(b.totalInr)}</span>
                <Badge value={b.status} />
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Quotations">
          {customer.quotations.length === 0 && <p className="text-sm text-charcoal/70">None yet.</p>}
          <ul className="divide-y divide-charcoal/5 text-sm">
            {customer.quotations.map((q) => (
              <li key={q.id} className="flex items-center justify-between py-2">
                <Link href={`/admin/quotations/${q.id}`} className="font-medium text-forest hover:underline">{q.number}</Link>
                <span className="text-charcoal/70">{inr(q.totalInr)}</span>
                <Badge value={q.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Enquiry history">
        {enquiries.length === 0 && <p className="text-sm text-charcoal/70">No linked enquiries.</p>}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {enquiries.map((e) => (
            <li key={e.id} className="py-2">
              <span className="text-charcoal/70">{fmtDate(e.createdAt)}</span> · {e.message ?? e.destination ?? "Enquiry"} <Badge value={e.status} />
            </li>
          ))}
        </ul>
      </Card>

      {canManage && (
        <ActionForm
          action={deleteCustomer}
          submitLabel="Archive customer"
          confirm="Archive this customer? They can't be archived while they have active bookings."
          buttonClassName="rounded-sm border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <input type="hidden" name="id" value={customer.id} />
        </ActionForm>
      )}
    </div>
  );
}
