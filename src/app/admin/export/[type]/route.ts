import { NextResponse } from "next/server";
import { getStaff } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { toCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import type { AdminModule } from "@/lib/permissions";

const MODULE: Record<string, AdminModule> = { bookings: "bookings", payments: "payments", expenses: "expenses", customers: "customers" };
const LIMIT = 5000;

export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const adminModule = MODULE[type];
  if (!adminModule) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const staff = await getStaff(adminModule, "view");
  if (!staff) return NextResponse.json({ message: "Unauthorised" }, { status: 401 });

  let csv = "";
  if (type === "bookings") {
    const rows = await prisma.booking.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: LIMIT, include: { customer: { select: { name: true, email: true } } } });
    csv = toCsv(["Number", "Customer", "Email", "Package", "Travel date", "Adults", "Children", "Total INR", "Status", "Created"], rows.map((b) => [b.number, b.customer.name, b.customer.email, b.packageSlug, b.travelDate.toISOString().slice(0, 10), b.adults, b.children, b.totalInr, b.status, b.createdAt]));
  } else if (type === "payments") {
    const rows = await prisma.payment.findMany({ orderBy: { createdAt: "desc" }, take: LIMIT, include: { booking: { select: { number: true } } } });
    csv = toCsv(["Booking", "Amount INR", "Method", "Status", "Reference", "Created"], rows.map((p) => [p.booking.number, p.amountInr, p.method, p.status, p.reference, p.createdAt]));
  } else if (type === "expenses") {
    const rows = await prisma.expense.findMany({ where: { deletedAt: null }, orderBy: { date: "desc" }, take: LIMIT });
    csv = toCsv(["Date", "Category", "Amount INR", "Description"], rows.map((e) => [e.date.toISOString().slice(0, 10), e.category, e.amountInr, e.description]));
  } else {
    const rows = await prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: LIMIT });
    csv = toCsv(["Name", "Email", "Phone", "Created"], rows.map((c) => [c.name, c.email, c.phone, c.createdAt]));
  }
  await audit(staff, "export", "Export", type);
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${type}.csv"`, "Cache-Control": "no-store" } });
}
