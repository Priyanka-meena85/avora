import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isUniqueViolation } from "@/lib/payments";

export type Portal =
  | { status: "anon" }
  | { status: "unverified"; user: { id: string; name: string; email: string } }
  | { status: "ok"; user: { id: string; name: string; email: string }; customer: { id: string; name: string; email: string | null; phone: string | null; address: string | null } };

/**
 * Resolve the signed-in user's Customer record, read from the DATABASE (never the JWT).
 * A customer row is only linked to a user by email once that email is verified, so
 * registering someone else's address can't expose their bookings.
 */
export async function getPortal(): Promise<Portal> {
  const session = await auth();
  if (!session?.user?.id) return { status: "anon" };
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, emailVerified: true } });
  if (!user) return { status: "anon" };
  if (!user.emailVerified) return { status: "unverified", user };

  const email = user.email.toLowerCase();
  let customer = await prisma.customer.findUnique({ where: { userId: user.id } });
  if (!customer) {
    const existing = await prisma.customer.findFirst({ where: { email, userId: null, deletedAt: null } });
    try {
      customer = existing
        ? await prisma.customer.update({ where: { id: existing.id }, data: { userId: user.id } })
        : await prisma.customer.create({ data: { name: user.name, email, userId: user.id } });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      customer = await prisma.customer.findUnique({ where: { userId: user.id } });
    }
  }
  if (!customer) return { status: "anon" };
  return { status: "ok", user, customer };
}

/** For server actions / API routes: throws "Not authorised." unless a verified customer is signed in. */
export async function requireCustomer() {
  const portal = await getPortal();
  if (portal.status !== "ok") throw new Error("Not authorised.");
  return portal;
}
