import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { ROLE_LABELS, type Role } from "@/lib/permissions";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, Empty, PageHeader, fmtDate, inr, inputCls, labelCls } from "@/components/admin/ui";
import Link from "next/link";
import { createEmployee, generatePayroll, markAttendance, setBonus, toggleEmployee, togglePf } from "./actions";

export const metadata: Metadata = { title: "Employees" };

export default async function EmployeesPage() {
  await requireStaffPage("employees", "manage");
  const todayStr = new Date().toISOString().slice(0, 10);
  const monthStart = new Date(`${todayStr.slice(0, 7)}-01T00:00:00Z`);
  const today = new Date(`${todayStr}T00:00:00Z`);

  const employees = await prisma.employee.findMany({ orderBy: { createdAt: "asc" }, include: { attendance: { where: { date: { gte: monthStart } } } } });
  const users = await prisma.user.findMany({ where: { id: { in: employees.map((e) => e.userId) } }, select: { id: true, name: true, email: true, role: true } });
  const slips = await prisma.salarySlip.findMany({ orderBy: [{ month: "desc" }, { createdAt: "desc" }], take: 60 });
  const prevMonth = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  const payroll = employees.filter((e) => e.active).reduce((s, e) => s + e.salaryInr, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Employees" description={`Monthly payroll (active): ${inr(payroll)}. Salary details are visible to super admins only.`} />
      <Card title="Add employee">
        <ActionForm action={createEmployee} submitLabel="Add employee" className="grid gap-3 sm:grid-cols-4">
          <label className={labelCls}>Account email<input name="email" type="email" required className={inputCls} /></label>
          <label className={labelCls}>Department<input name="department" required className={inputCls} /></label>
          <label className={labelCls}>Monthly salary (₹)<input name="salaryInr" type="number" min={0} required className={inputCls} /></label>
          <label className={labelCls}>Joined<input name="joiningDate" type="date" defaultValue={todayStr} required className={inputCls} /></label>
        </ActionForm>
      </Card>
      <Card title="Payroll">
        <ActionForm action={generatePayroll} submitLabel="Generate salary slips" confirm="Generate slips for every active employee for this month? Existing slips are kept." className="flex flex-wrap items-end gap-3">
          <label className={labelCls}>Month<input name="month" type="month" defaultValue={prevMonth} max={prevMonth} required className={inputCls} /></label>
        </ActionForm>
        <p className="mt-2 text-xs text-charcoal/50">Net pay = salary minus one working day&apos;s pay (Mon–Sat) for each day marked absent. Leave days are paid.</p>
        {slips.length > 0 && (
          <table className="mt-4 w-full text-left text-sm">
            <thead><tr className="text-xs uppercase tracking-wide text-charcoal/50"><th className="py-2">Month</th><th>Employee</th><th>Gross</th><th>Absent</th><th>Deduction</th><th>PF</th><th>Bonus</th><th>Net</th><th /></tr></thead>
            <tbody>{slips.map((sl) => {
              const emp = employees.find((e) => e.id === sl.employeeId);
              const u = users.find((x) => x.id === emp?.userId);
              return <tr key={sl.id} className="border-t border-charcoal/5"><td className="py-2">{sl.month}</td><td>{u?.name ?? "—"}</td><td>{inr(sl.grossInr)}</td><td>{sl.absentDays}/{sl.workingDays}</td><td>{inr(sl.deductionInr)}</td><td>{inr(sl.pfInr)}</td><td><ActionForm action={setBonus} submitLabel="Set" className="flex items-center gap-1" buttonClassName="text-xs text-forest hover:underline"><input type="hidden" name="id" value={sl.id} /><input name="bonusInr" type="number" min={0} defaultValue={sl.bonusInr} className="w-20 rounded-sm border border-charcoal/15 px-1 py-0.5 text-xs" /></ActionForm></td><td className="font-semibold">{inr(sl.netInr)}</td><td><Link href={`/admin/employees/slip/${sl.id}`} className="text-xs text-forest hover:underline">Print</Link></td></tr>;
            })}</tbody>
          </table>
        )}
      </Card>
      {employees.length === 0 ? <Empty>No employees yet.</Empty> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/50"><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Salary</th><th className="px-4 py-3">This month</th><th className="px-4 py-3">Today</th><th /></tr></thead>
            <tbody>{employees.map((e) => {
              const u = users.find((x) => x.id === e.userId);
              const todayRow = e.attendance.find((a) => a.date.getTime() === today.getTime());
              const present = e.attendance.filter((a) => a.status === "present").length;
              const leave = e.attendance.filter((a) => a.status === "leave").length;
              return (
                <tr key={e.id} className="border-b border-charcoal/5 align-top">
                  <td className="px-4 py-3"><strong>{u?.name ?? "Unknown"}</strong><div className="text-xs text-charcoal/50">{u?.email} · {u ? ROLE_LABELS[u.role as Role] : ""} · since {fmtDate(e.joiningDate)}</div></td>
                  <td className="px-4 py-3">{e.department}</td><td className="px-4 py-3">{inr(e.salaryInr)}</td>
                  <td className="px-4 py-3 text-charcoal/70">{present} present · {leave} leave</td>
                  <td className="px-4 py-3">
                    {e.active ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {todayRow && <Badge value={todayRow.status === "present" ? "completed" : todayRow.status === "leave" ? "pending" : "cancelled"} />}
                        {(["present", "absent", "leave"] as const).map((s) => (
                          <ActionForm key={s} action={markAttendance} submitLabel={s} buttonClassName="rounded-sm border border-charcoal/15 px-2 py-1 text-xs capitalize hover:bg-ivory"><input type="hidden" name="employeeId" value={e.id} /><input type="hidden" name="date" value={todayStr} /><input type="hidden" name="status" value={s} /></ActionForm>
                        ))}
                      </div>
                    ) : <span className="text-charcoal/50">Inactive</span>}
                  </td>
                  <td className="flex flex-col gap-1 px-4 py-3"><ActionForm action={togglePf} submitLabel={e.pfApplicable ? "PF: on" : "PF: off"} buttonClassName="text-xs font-medium text-charcoal/60 hover:underline"><input type="hidden" name="id" value={e.id} /></ActionForm><ActionForm action={toggleEmployee} submitLabel={e.active ? "Deactivate" : "Activate"} buttonClassName="text-xs font-medium text-forest hover:underline"><input type="hidden" name="id" value={e.id} /></ActionForm></td>
                </tr>
              );
            })}</tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
