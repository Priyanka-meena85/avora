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
  { href: "/admin/notifications", label: "Notifications", icon: "notifications", module: "notifications" },
  { href: "/admin/packages", label: "Packages", icon: "packages", module: "packages" },
  { href: "/admin/destinations", label: "Destinations", icon: "destinations", module: "packages" },
  { href: "/admin/media", label: "Media library", icon: "media", module: "cms" },
  { href: "/admin/posts", label: "Journal posts", icon: "posts", module: "cms" },
  { href: "/admin/leads", label: "Leads", icon: "leads", module: "leads" },
  { href: "/admin/customers", label: "Customers", icon: "customers", module: "customers" },
  { href: "/admin/reviews", label: "Reviews", icon: "reviews", module: "customers" },
  { href: "/admin/quotations", label: "Quotations", icon: "quotations", module: "quotations" },
  { href: "/admin/bookings", label: "Bookings", icon: "bookings", module: "bookings" },
  { href: "/admin/payments", label: "Payments & refunds", icon: "payments", module: "payments" },
  { href: "/admin/invoices", label: "Invoices", icon: "invoices", module: "payments" },
  { href: "/admin/expenses", label: "Expenses", icon: "expenses", module: "expenses" },
  { href: "/admin/vendors", label: "Vendors", icon: "vendors", module: "vendors" },
  { href: "/admin/trips", label: "Trips", icon: "trips", module: "trips" },
  { href: "/admin/tasks", label: "Tasks", icon: "tasks", module: "tasks" },
  { href: "/admin/reports", label: "Reports", icon: "reports", module: "reports" },
  { href: "/admin/resources", label: "Hotels & vehicles", icon: "resources", module: "resources" },
  { href: "/admin/visa", label: "Visa", icon: "visa", module: "visa" },
  { href: "/admin/coupons", label: "Coupons", icon: "coupons", module: "marketing" },
  { href: "/admin/campaigns", label: "Email campaigns", icon: "campaigns", module: "marketing" },
  { href: "/admin/employees", label: "Employees", icon: "employees", module: "employees" },
  { href: "/admin/settings", label: "Site settings", icon: "settings", module: "cms" },
  { href: "/admin/departures", label: "Departure dates", icon: "departures", module: "departures" },
  { href: "/admin/team", label: "Team & roles", icon: "team", module: "team" },
  { href: "/admin/security", label: "Security (2FA)", icon: "security", module: "dashboard" },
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
  // TEMP: the emailVerified requirement is relaxed below (in auth.ts too) so admin
  // access works before RESEND_API_KEY is configured. Restore `!user.emailVerified`
  // to the condition once real verification emails are going out.
  if (!user || !isStaff(user.role)) redirect("/");

  const items = ITEMS.filter((i) => can(user.role, i.module));

  return (
    <div className="bg-ivory pt-28 pb-20">
      <Container className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="px-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            {ROLE_LABELS[user.role as Role]}
          </p>
          <p className="mb-4 truncate px-4 text-sm text-charcoal/70">{user.name}</p>
          <AdminNav items={items.map(({ href, label, icon }) => ({ href, label, icon }))} />
        </aside>
        <main className="min-w-0">{children}</main>
      </Container>
    </div>
  );
}
