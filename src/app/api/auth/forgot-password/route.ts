import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { checkSpam } from "@/lib/antispam";
import { sendEmail } from "@/lib/email";
import { siteConfig } from "@/config/site";

const schema = z.object({ email: z.email().trim() });

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const allowed = await checkRateLimit(`forgot-password:${ip}`, 5, 60 * 60 * 1000);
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
    return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();

  // Always respond the same way whether or not the account exists, so this
  // endpoint can't be used to enumerate registered emails.
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      await prisma.passwordResetToken.create({
        data: { token, userId: user.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
      });

      const resetUrl = new URL("/reset-password", request.url);
      resetUrl.searchParams.set("token", token);

      await sendEmail({
        to: user.email,
        subject: `Reset your ${siteConfig.name} password`,
        html: `
          <p>Hi ${user.name},</p>
          <p>We received a request to reset your password. Click the link below to choose a new one:</p>
          <p><a href="${resetUrl.toString()}">Reset my password</a></p>
          <p>This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
        `,
      }).catch((error) => console.error("[forgot-password] email failed:", error));
    }
  } catch (error) {
    console.error("[forgot-password] failed:", error);
  }

  return NextResponse.json({ ok: true });
}
