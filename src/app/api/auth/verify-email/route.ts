import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const home = new URL("/", request.url);

  if (!token) {
    home.searchParams.set("verify", "invalid");
    return NextResponse.redirect(home);
  }

  const record = await prisma.emailVerificationToken.findUnique({ where: { token } });

  if (!record || record.expiresAt < new Date()) {
    home.searchParams.set("verify", "invalid");
    return NextResponse.redirect(home);
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: new Date() } }),
    prisma.emailVerificationToken.delete({ where: { token } }),
  ]);

  home.searchParams.set("verify", "success");
  return NextResponse.redirect(home);
}
