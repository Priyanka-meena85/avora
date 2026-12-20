import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { getSettings } from "@/lib/settings";
import PrintButton from "@/components/admin/PrintButton";
import { inr } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Salary slip" };

export default async function SalarySlipPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("employees", "manage");
  const { id } = await params;
  const slip = await prisma.salarySlip.findUnique({ where: { id } });
  if (!slip) notFound();
  const emp = await prisma.employee.findUnique({ where: { id: slip.employeeId } });
  const user = emp ? await prisma.user.findUnique({ where: { id: emp.userId }, select: { name: true, email: true } }) : null;
  const co = await getSettings();
  const row = (label: string, v: string, bold = false) => <tr className="border-t border-charcoal/10"><td className="py-2">{label}</td><td className={`py-2 text-right ${bold ? "font-semibold" : ""}`}>{v}</td></tr>;
  return (
    <div className="mx-auto max-w-xl rounded-sm border border-charcoal/10 bg-white p-8">
      <div className="flex items-start justify-between">
        <div><h1 className="font-display text-2xl font-semibold text-forest">Salary slip</h1><p className="text-sm text-charcoal/60">{slip.month}</p>{co.company_address && <p className="mt-1 text-xs text-charcoal/50">{co.company_address}</p>}</div>
        <PrintButton />
      </div>
      <p className="mt-4 text-sm"><strong>{user?.name}</strong> · {emp?.department}<br /><span className="text-charcoal/50">{user?.email}</span></p>
      <table className="mt-4 w-full text-sm"><tbody>
        {row("Gross salary", inr(slip.grossInr))}
        {row(`Absent days (${slip.absentDays} of ${slip.workingDays} working days)`, `− ${inr(slip.deductionInr)}`)}
        {row("Provident fund (employee 12%)", `− ${inr(slip.pfInr)}`)}
        {row("Bonus", `+ ${inr(slip.bonusInr)}`)}
        {row("Net pay", inr(slip.netInr), true)}
      </tbody></table>
      <p className="mt-6 text-xs text-charcoal/50">Income tax (TDS) is not calculated here; your accountant should handle it separately.</p>
    </div>
  );
}
