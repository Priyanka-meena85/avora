import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { can, type AdminModule, type Level } from "@/lib/permissions";

export interface Staff {
  id: string;
  email: string;
  name: string;
  role: string;
}

/**
 * Resolve the signed-in staff member from the DATABASE, not the JWT, so a demoted or
 * unverified user loses access immediately. Returns null if not allowed.
 */
export async function getStaff(module: AdminModule, need: Level = "view"): Promise<Staff | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, role: true, emailVerified: true },
  });
  if (!user || !user.emailVerified || !can(user.role, module, need)) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

/** For pages: unauthenticated users go to login, signed-in non-staff go home. */
export async function requireStaffPage(module: AdminModule, need: Level = "view"): Promise<Staff> {
  const staff = await getStaff(module, need);
  if (staff) return staff;
  const session = await auth();
  redirect(session?.user ? "/" : "/login");
}

/** For server actions: throw on failure. */
export async function requireStaffAction(module: AdminModule, need: Level): Promise<Staff> {
  const staff = await getStaff(module, need);
  if (!staff) throw new Error("Not authorised.");
  return staff;
}
