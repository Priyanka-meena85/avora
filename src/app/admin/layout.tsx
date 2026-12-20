import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { can, isStaff, ROLE_LABELS, type AdminModule, type Role } from "@/lib/permissions";
import Container from "@/components/ui/Container";
import AdminNav, { type NavItem } from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Avora Admin" },
  robots: { index: false, follow: false },
};

const ITEMS: (NavItem & { module: AdminModule })[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", module: "dashboard" },
  { href: "/admin/leads", label: "Leads", icon: "leads", module: "leads" },
  { href: "/admin/departures", label: "Departure dates", icon: "departures", module: "departures" },
  { href: "/admin/team", label: "Team & roles", icon: "team", module: "team" },
  { href: "/admin/audit", label: "Audit log", icon: "audit", module: "audit" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Authoritative check against the database; the JWT alone is never trusted here.
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, role: true, emailVerified: true },
  });
  if (!user || !user.emailVerified || !isStaff(user.role)) redirect("/");

  const items = ITEMS.filter((i) => can(user.role, i.module));

  return (
    <div className="bg-ivory pt-28 pb-20">
      <Container className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="px-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            {ROLE_LABELS[user.role as Role]}
          </p>
          <p className="mb-4 truncate px-4 text-sm text-charcoal/60">{user.name}</p>
          <AdminNav items={items.map(({ href, label, icon }) => ({ href, label, icon }))} />
        </aside>
        <main className="min-w-0">{children}</main>
      </Container>
    </div>
  );
}
