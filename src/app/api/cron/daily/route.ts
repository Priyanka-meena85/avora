import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runDailyAutomations } from "@/lib/automations";

function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

/** Called once a day by Vercel Cron (which sends `Authorization: Bearer $CRON_SECRET`). */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ ok: false, message: "CRON_SECRET is not set." }, { status: 503 });
  if (!authorised(request)) return NextResponse.json({ ok: false }, { status: 401 });
  const report = await runDailyAutomations();
  return NextResponse.json({ ok: true, report });
}
