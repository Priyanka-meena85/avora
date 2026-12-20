import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { ROLE_LABELS, type Role } from "@/lib/permissions";
import RoleForm from "@/components/admin/RoleForm";

export const metadata: Metadata = { title: "Team & roles" };

export default async function TeamPage() {
  await requireStaffPage("team", "manage");
  const staff = await prisma.user.findMany({
    where: { role: { not: "customer" } },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true },
  });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">Team &amp; roles</h1>
        <p className="mt-2 text-sm text-charcoal/70">
          Grant staff access to a registered, email-verified account. Choose Customer to revoke access.
          Changes take effect immediately and are recorded in the audit log.
        </p>
      </div>
      <RoleForm />
      <ul className="divide-y divide-charcoal/5 rounded-sm border border-charcoal/10 bg-white text-sm">
        {staff.map((u) => (
          <li key={u.id} className="flex items-center justify-between px-4 py-3">
            <span>
              <span className="font-medium">{u.name}</span>{" "}
              <span className="text-charcoal/70">{u.email}</span>
            </span>
            <span className="rounded-sm bg-ivory px-3 py-1 text-xs font-semibold text-forest">
              {ROLE_LABELS[u.role as Role]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
