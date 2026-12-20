import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { checkSpam } from "@/lib/antispam";
import { sendEmail } from "@/lib/email";
import { siteConfig } from "@/config/site";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  email: z.email("Please enter a valid email.").trim(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[a-zA-Z]/, "Password must contain at least one letter.")
    .regex(/[0-9]/, "Password must contain at least one number."),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  // 5 signups per hour per IP — generous for real users, costly for bots given
  // the bcrypt hashing + DB write on every attempt.
  const allowed = await checkRateLimit(`signup:${ip}`, 5, 60 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please try again later." },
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
  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  const { name, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true },
    });

    const token = crypto.randomBytes(32).toString("hex");
    await prisma.emailVerificationToken.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const verifyUrl = new URL("/api/auth/verify-email", request.url);
    verifyUrl.searchParams.set("token", token);

    sendEmail({
      to: user.email,
      subject: `Verify your ${siteConfig.name} account`,
      html: `
        <p>Hi ${user.name},</p>
        <p>Welcome to ${siteConfig.name}. Please verify your email address by clicking the link below:</p>
        <p><a href="${verifyUrl.toString()}">Verify my email</a></p>
        <p>This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>
      `,
    }).catch((error) => console.error("[signup] verification email failed:", error));

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("[signup] failed:", error);
    return NextResponse.json(
      { error: "We couldn't create your account right now. Please try again shortly." },
      { status: 500 },
    );
  }
}
