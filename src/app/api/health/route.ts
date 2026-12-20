import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Uptime probe: 200 when the app can reach its database, 503 otherwise. Reveals nothing else. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
