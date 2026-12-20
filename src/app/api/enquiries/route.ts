import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { checkSpam } from "@/lib/antispam";
import { notifyRoles } from "@/lib/notify";

const enquirySchema = z.object({
  source: z.enum(["contact", "custom_trip_planner"]),
  name: z.string().trim().min(1, "Name is required."),
  email: z.email("Please enter a valid email.").trim(),
  phone: z.string().trim().optional(),
  destination: z.string().trim().optional(),
  travelDates: z.string().trim().optional(),
  travellers: z.string().trim().optional(),
  budget: z.string().trim().optional(),
  message: z.string().trim().optional(),
  packageSlug: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const allowed = await checkRateLimit(`enquiry:${ip}`, 10, 60 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const spam = await checkSpam(body, ip);
  if (spam === "bot") return NextResponse.json({ ok: true }, { status: 201 }); // pretend success; store nothing
  if (spam !== "ok") {
    return NextResponse.json(
      { error: "We couldn't verify you're human. Please wait a moment and try again." },
      { status: 400 },
    );
  }
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  try {
    const enquiry = await prisma.enquiry.create({ data: { ...parsed.data, email: parsed.data.email.toLowerCase() } });
    await notifyRoles(["sales", "super_admin"], `New enquiry from ${enquiry.name}`, "/admin/leads");
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("[enquiries] failed:", error);
    return NextResponse.json(
      { error: "We couldn't submit your enquiry right now. Please try again shortly." },
      { status: 500 },
    );
  }
}
