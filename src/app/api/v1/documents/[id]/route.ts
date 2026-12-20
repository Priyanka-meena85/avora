import { NextResponse } from "next/server";
import { getStaff } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { getPortal } from "@/lib/customer-portal";
import { prisma } from "@/lib/prisma";

/** Private document download: staff with visa access, or the owning customer. Never cached, never public. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await getStaff("visa", "view");
  const portal = staff ? null : await getPortal();
  const customer = portal?.status === "ok" ? portal : null;
  if (!staff && !customer) return NextResponse.json({ message: "Unauthorised." }, { status: 401 });

  const doc = await prisma.document.findFirst({
    where: { id, ...(customer ? { visaApplication: { customerId: customer.customer.id } } : {}) },
  });
  if (!doc) return NextResponse.json({ message: "Not found." }, { status: 404 });

  const actor = staff ?? customer!.user;
  await audit(actor, "document.download", "Document", doc.id, { visaApplicationId: doc.visaApplicationId });
  return new NextResponse(new Uint8Array(doc.data), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `attachment; filename="${doc.filename}"`,
      "Content-Length": String(doc.size),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
