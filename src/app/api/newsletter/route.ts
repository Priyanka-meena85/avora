import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { checkSpam } from "@/lib/antispam";

const schema = z.object({ email: z.email("Please enter a valid email.").trim() });

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const allowed = await checkRateLimit(`newsletter:${ip}`, 10, 60 * 60 * 1000);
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
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();

  try {
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      create: { email },
      update: {},
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("[newsletter] failed:", error);
    return NextResponse.json(
      { error: "We couldn't subscribe you right now. Please try again shortly." },
      { status: 500 },
    );
  }
}
