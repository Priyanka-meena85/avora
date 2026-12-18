import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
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
          if (!valid) return null;

          // Admin status is derived from ADMIN_EMAILS rather than toggled through
          // a UI — reconcile the DB flag with it on every successful login so it
          // stays in sync whenever that env var changes.
          const adminEmails = (process.env.ADMIN_EMAILS ?? "")
            .split(",")
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean);
          const isAdmin = adminEmails.includes(user.email.toLowerCase());
          if (isAdmin !== user.isAdmin) {
            await prisma.user.update({ where: { id: user.id }, data: { isAdmin } });
          }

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
