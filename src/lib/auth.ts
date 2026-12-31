import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { isStaff } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Sliding session: expires after 7 days of inactivity; the token is re-issued at most once a day while in use.
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60, updateAge: 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      authorize: async (credentials, request) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        try {
          const ip = getClientIp(request);
          // 10 attempts per 15 minutes per IP+email — slows brute-forcing a
          // single account without locking out a whole shared IP for long.
          const allowed = await checkRateLimit(
            `login:${ip}:${email.toLowerCase()}`,
            10,
            15 * 60 * 1000,
          );
          if (!allowed) return null;

          const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
          if (!user) return null;

          const valid = await bcrypt.compare(password, user.passwordHash);
          if (!valid) {
            await audit({ id: user.id, email: user.email }, "auth.login_failed", "User", user.id, { ip });
            return null;
          }

          // Bootstrap: emails in ADMIN_EMAILS become super admins. Normally this only
          // happens once the address is verified — otherwise anyone could pre-register
          // an admin's email — but that check is TEMPORARILY relaxed below (and in
          // admin/layout.tsx) until RESEND_API_KEY is configured and verification
          // emails actually go out. Restore `user.emailVerified &&` / `Boolean(user.emailVerified)`
          // once they do. All other roles are managed in /admin/team and are never
          // overwritten here.
          const adminEmails = (process.env.ADMIN_EMAILS ?? "")
            .split(",")
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean);
          let role = user.role;
          if (adminEmails.includes(user.email.toLowerCase()) && role !== "super_admin") {
            role = "super_admin";
          }
          const isAdmin = isStaff(role);
          if (isAdmin !== user.isAdmin || role !== user.role) {
            await prisma.user.update({ where: { id: user.id }, data: { isAdmin, role } });
          }

          if (isStaff(role)) await audit({ id: user.id, email: user.email }, "auth.login", "User", user.id, { ip });
          return { id: user.id, name: user.name, email: user.email, isAdmin };
        } catch (error) {
          console.error("[auth] authorize failed:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.isAdmin = Boolean(user.isAdmin);
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.isAdmin = Boolean(token.isAdmin as boolean | undefined);
      }
      return session;
    },
  },
});
