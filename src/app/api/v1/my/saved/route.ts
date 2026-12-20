import { NextResponse } from "next/server";
import { getPortal } from "@/lib/customer-portal";
import { prisma } from "@/lib/prisma";

/** Slugs the signed-in customer has saved (empty for anonymous visitors). */
export async function GET() {
  const portal = await getPortal();
  if (portal.status !== "ok") return NextResponse.json({ slugs: [] }, { headers: { "Cache-Control": "no-store" } });
  const rows = await prisma.savedPackage.findMany({ where: { customerId: portal.customer.id }, select: { packageSlug: true } });
  return NextResponse.json({ slugs: rows.map((r) => r.packageSlug) }, { headers: { "Cache-Control": "no-store" } });
}
