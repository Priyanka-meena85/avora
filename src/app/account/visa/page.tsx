import type { Metadata } from "next";
import { getPortal } from "@/lib/customer-portal";
import { prisma } from "@/lib/prisma";
import DocumentUpload from "@/components/admin/DocumentUpload";
import { Badge, Card, Empty, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Visa & documents" };

export default async function MyVisa() {
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  const apps = await prisma.visaApplication.findMany({
    where: { customerId: portal.customer.id },
    orderBy: { createdAt: "desc" },
    include: { documents: { orderBy: { createdAt: "desc" }, select: { id: true, filename: true, size: true } } },
  });
  if (apps.length === 0) return <Empty>No visa applications yet. If you need help with a visa, our team will set one up for you here.</Empty>;
  return (
    <div className="flex flex-col gap-4">
      {apps.map((a) => (
        <Card key={a.id} title={`${a.country} visa`}>
          <p className="text-sm">Status: <Badge value={a.status === "documents_pending" ? "pending" : a.status} /> <span className="capitalize">{a.status.replace("_", " ")}</span>{a.expiryDate ? ` · valid until ${fmtDate(a.expiryDate)}` : ""}</p>
          {a.status === "documents_pending" && <p className="mt-2 text-sm text-charcoal/70">Please upload a clear copy of your passport and any documents we asked for.</p>}
          <ul className="mt-3 divide-y divide-charcoal/5 text-sm">
            {a.documents.map((d) => <li key={d.id} className="py-2"><a href={`/api/v1/documents/${d.id}`} className="font-medium text-forest hover:underline">{d.filename}</a> <span className="text-charcoal/50">· {(d.size / 1024).toFixed(0)} KB</span></li>)}
            {a.documents.length === 0 && <li className="py-2 text-charcoal/50">Nothing uploaded yet.</li>}
          </ul>
          {a.status !== "approved" && a.status !== "rejected" && <div className="mt-4 border-t border-charcoal/10 pt-4"><DocumentUpload applicationId={a.id} /></div>}
        </Card>
      ))}
    </div>
  );
}
