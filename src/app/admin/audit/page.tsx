import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";

export const metadata: Metadata = { title: "Audit log" };

const fmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "medium" });

export default async function AuditPage() {
  await requireStaffPage("audit", "view");
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">Audit log</h1>
        <p className="mt-2 text-sm text-charcoal/70">Most recent 200 staff actions. Read-only.</p>
      </div>
      <div className="overflow-x-auto rounded-sm border border-charcoal/10 bg-white">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/70">
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Who</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-charcoal/70">
                  Nothing recorded yet.
                </td>
              </tr>
            )}
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-charcoal/5 align-top">
                <td className="whitespace-nowrap px-4 py-3 text-charcoal/70">{fmt.format(l.createdAt)}</td>
                <td className="px-4 py-3">{l.userEmail}</td>
                <td className="whitespace-nowrap px-4 py-3 font-medium">{l.action}</td>
                <td className="max-w-md break-words px-4 py-3 text-xs text-charcoal/70">
                  {l.entityType}
                  {l.entityId ? ` ${l.entityId}` : ""} {l.metadata ? JSON.stringify(l.metadata) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
