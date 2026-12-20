import { cookies } from "next/headers";
import { STEP_COOKIE } from "@/lib/admin-guard";
import { makeStepCookie } from "@/lib/totp";

/** Mark this browser as having passed the two-factor check. Server-internal only: never export from a "use server" file. */
export async function setStepCookie(userId: string) {
  const jar = await cookies();
  jar.set(STEP_COOKIE, makeStepCookie(userId), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 12 * 3600 });
}
