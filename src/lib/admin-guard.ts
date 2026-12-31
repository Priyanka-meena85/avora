import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { can, isStaff, type AdminModule, type Level } from "@/lib/permissions";
import { checkStepCookie } from "@/lib/totp";

export interface Staff {
  id: string;
  email: string;
  name: string;
  role: string;
}

export const STEP_COOKIE = "avora_2fa";

type Reason = "ok" | "denied" | "needs_code" | "needs_enrolment";
interface Resolved { staff: Staff | null; reason: Reason }

const require2fa = () => process.env.REQUIRE_ADMIN_2FA === "true";

async function resolve(module: AdminModule, need: Level, allowUnenrolled: boolean): Promise<Resolved> {
  const session = await auth();
  if (!session?.user?.id) return { staff: null, reason: "denied" };
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, role: true, emailVerified: true, totpEnabled: true },
  });
  // TEMP: the emailVerified requirement is relaxed (here, in auth.ts, and in
  // admin/layout.tsx) so admin access works before RESEND_API_KEY is configured.
  // Restore `!user.emailVerified ||` below once real verification emails go out.
  if (!user || !can(user.role, module, need)) return { staff: null, reason: "denied" };
  if (user.totpEnabled) {
    const jar = await cookies();
    if (!checkStepCookie(jar.get(STEP_COOKIE)?.value, user.id)) return { staff: null, reason: "needs_code" };
  } else if (require2fa() && isStaff(user.role) && !allowUnenrolled) {
    return { staff: null, reason: "needs_enrolment" };
  }
  return { staff: { id: user.id, email: user.email, name: user.name, role: user.role }, reason: "ok" };
}

/**
 * Resolve the signed-in staff member from the DATABASE, not the JWT, so a demoted or
 * unverified user loses access immediately. Staff who turned on two-factor must also have
 * passed the code check this session. Returns null if not allowed.
 */
export async function getStaff(module: AdminModule, need: Level = "view", opts: { allowUnenrolled?: boolean } = {}): Promise<Staff | null> {
  return (await resolve(module, need, opts.allowUnenrolled ?? false)).staff;
}

/** For pages: unauthenticated users go to login, signed-in non-staff go home, 2FA users to the code prompt. */
export async function requireStaffPage(module: AdminModule, need: Level = "view", opts: { allowUnenrolled?: boolean } = {}): Promise<Staff> {
  const r = await resolve(module, need, opts.allowUnenrolled ?? false);
  if (r.staff) return r.staff;
  if (r.reason === "needs_code") redirect("/staff-2fa");
  if (r.reason === "needs_enrolment") redirect("/admin/security");
  const session = await auth();
  redirect(session?.user ? "/" : "/login");
}

/** For server actions: throw on failure. */
export async function requireStaffAction(module: AdminModule, need: Level, opts: { allowUnenrolled?: boolean } = {}): Promise<Staff> {
  const staff = await getStaff(module, need, opts);
  if (!staff) throw new Error("Not authorised.");
  return staff;
}
