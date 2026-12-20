import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import ActionForm from "@/components/admin/ActionForm";
import DocumentUpload from "@/components/admin/DocumentUpload";
import { Card, PageHeader, fmtDateTime, inputCls, labelCls } from "@/components/admin/ui";
import { deleteDocument, updateVisa } from "../actions";

export const metadata: Metadata = { title: "Visa application" };

export default async function VisaDetail({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaffPage("visa", "view");
  const canManage = can(staff.role, "visa", "manage");
  const { id } = await params;
  const v = await prisma.visaApplication.findUnique({
    where: { id },
    include: { customer: true, documents: { orderBy: { createdAt: "desc" }, select: { id: true, filename: true, size: true, createdAt: true, uploadedByCustomer: true } } },
  });
  if (!v) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`${v.country} visa`} description={v.customer.name} />
      <p className="text-sm"><Link href={`/admin/customers/${v.customerId}`} className="font-medium text-forest hover:underline">View customer →</Link></p>
      <Card title="Status">
        {canManage ? (
          <ActionForm action={updateVisa} submitLabel="Save" className="grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="id" value={v.id} />
            <label className={labelCls}>Status<select name="status" defaultValue={v.status} className={inputCls}>{["documents_pending", "submitted", "approved", "rejected"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></label>
            <label className={labelCls}>Visa expiry<input name="expiryDate" type="date" defaultValue={v.expiryDate?.toISOString().slice(0, 10) ?? ""} className={inputCls} /></label>
            <label className={labelCls}>Notes<input name="notes" defaultValue={v.notes ?? ""} className={inputCls} /></label>
          </ActionForm>
        ) : <p className="text-sm capitalize">{v.status.replace("_", " ")}</p>}
      </Card>
      <Card title={`Documents (${v.documents.length})`}>
        <ul className="divide-y divide-charcoal/5 text-sm">
          {v.documents.map((d) => (
            <li key={d.id} className="flex items-center justify-between py-2">
              <span><a href={`/api/v1/documents/${d.id}`} className="font-medium text-forest hover:underline">{d.filename}</a> <span className="text-charcoal/70">· {(d.size / 1024).toFixed(0)} KB · {fmtDateTime(d.createdAt)}{d.uploadedByCustomer ? " · from customer" : ""}</span></span>
              {canManage && <ActionForm action={deleteDocument} submitLabel="Delete" confirm="Permanently delete this document?" buttonClassName="text-xs font-medium text-red-600 hover:underline"><input type="hidden" name="id" value={d.id} /></ActionForm>}
            </li>
          ))}
          {v.documents.length === 0 && <li className="py-2 text-charcoal/70">No documents yet.</li>}
        </ul>
        {canManage && <div className="mt-4 border-t border-charcoal/10 pt-4"><DocumentUpload applicationId={v.id} /></div>}
      </Card>
    </div>
  );
}
