"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export async function unsubscribe(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  if (token.length < 20 || token.length > 100) return;
  await prisma.newsletterSubscriber.deleteMany({ where: { unsubscribeToken: token } });
  redirect("/unsubscribe?done=1");
}
