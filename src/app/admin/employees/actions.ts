"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { computeSalary } from "@/lib/business";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  email: z.email("Enter the staff member's account email.").trim().toLowerCase(),
  department: z.string().trim().min(2, "Enter a department.").max(60),
  salaryInr: z.coerce.number().int().min(0).max(100_000_000),
  joiningDate: z.string().refine(isIsoDate, "Choose a joining date."),
});

export async function createEmployee(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("employees.create", async () => {
    const actor = await requireStaffAction("employees", "manage");
    const parsed = createSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const user = await prisma.user.findUnique({ where: { email: d.email } });
    if (!user) return fail("No account with that email. They need to register first.");
    if (await prisma.employee.findUnique({ where: { userId: user.id } })) return fail("That person is already on the employee list.");
    const e = await prisma.employee.create({ data: { userId: user.id, department: d.department, salaryInr: d.salaryInr, joiningDate: toDbDate(d.joiningDate) } });
    await audit(actor, "employee.create", "Employee", e.id, { email: d.email });
    revalidatePath("/admin/employees");
    return ok("Employee added.");
  });
}

const attSchema = z.object({
  employeeId: z.string().min(1),
  date: z.string().refine(isIsoDate, "Invalid date."),
  status: z.enum(["present", "absent", "leave"]),
});

export async function markAttendance(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("employees.attendance", async () => {
    const actor = await requireStaffAction("employees", "manage");
    const parsed = attSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    if (d.date > new Date().toISOString().slice(0, 10)) return fail("Can't mark attendance for a future date.");
    if (!(await prisma.employee.findFirst({ where: { id: d.employeeId, active: true } }))) return fail("Employee not found.");
    const date = toDbDate(d.date);
    await prisma.attendance.upsert({ where: { employeeId_date: { employeeId: d.employeeId, date } }, update: { status: d.status }, create: { employeeId: d.employeeId, date, status: d.status } });
    await audit(actor, "attendance.mark", "Employee", d.employeeId, { date: d.date, status: d.status });
    revalidatePath("/admin/employees");
    return ok("Saved.");
  });
}

export async function toggleEmployee(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("employees.toggle", async () => {
    const actor = await requireStaffAction("employees", "manage");
    const id = String(form.get("id") ?? "");
    const e = await prisma.employee.findUnique({ where: { id } });
    if (!e) return fail("Employee not found.");
    await prisma.employee.update({ where: { id }, data: { active: !e.active } });
    await audit(actor, e.active ? "employee.deactivate" : "employee.activate", "Employee", id);
    revalidatePath("/admin/employees");
    return ok(e.active ? "Marked inactive." : "Marked active.");
  });
}

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a month.");

/** Generate salary slips for all active employees for a finished month. Existing slips are never overwritten. */
export async function generatePayroll(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("employees.payroll", async () => {
    const actor = await requireStaffAction("employees", "manage");
    const parsed = monthSchema.safeParse(String(form.get("month") ?? ""));
    if (!parsed.success) return fail("Choose a month.");
    const month = parsed.data;
    const thisMonth = new Date().toISOString().slice(0, 7);
    if (month >= thisMonth) return fail("Payroll can only be generated for a month that has finished.");
    const start = new Date(`${month}-01T00:00:00Z`);
    const [y, m] = month.split("-").map(Number);
    const end = new Date(Date.UTC(y, m, 1));

    const employees = await prisma.employee.findMany({ where: { active: true, joiningDate: { lt: end } } });
    let created = 0;
    for (const e of employees) {
      if (await prisma.salarySlip.findUnique({ where: { employeeId_month: { employeeId: e.id, month } } })) continue;
      const absent = await prisma.attendance.count({ where: { employeeId: e.id, date: { gte: start, lt: end }, status: "absent" } });
      const pay = computeSalary(e.salaryInr, month, absent, { pf: e.pfApplicable });
      await prisma.salarySlip.create({ data: { employeeId: e.id, month, grossInr: e.salaryInr, absentDays: pay.absentDays, workingDays: pay.workingDays, deductionInr: pay.deductionInr, pfInr: pay.pfInr, netInr: pay.netInr } });
      created++;
    }
    await audit(actor, "payroll.generate", "SalarySlip", null, { month, created });
    revalidatePath("/admin/employees");
    return ok(created ? `Generated ${created} salary slip(s) for ${month}.` : `Nothing to generate: all slips for ${month} already exist.`);
  });
}

export async function setBonus(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("employees.bonus", async () => {
    const actor = await requireStaffAction("employees", "manage");
    const id = String(form.get("id") ?? "");
    const bonus = z.coerce.number().int().min(0).max(10_000_000).safeParse(form.get("bonusInr"));
    if (!bonus.success) return fail("Enter a bonus amount (0 or more).");
    const slip = await prisma.salarySlip.findUnique({ where: { id } });
    if (!slip) return fail("Salary slip not found.");
    const earned = slip.grossInr - slip.deductionInr;
    await prisma.salarySlip.update({ where: { id }, data: { bonusInr: bonus.data, netInr: earned + bonus.data - slip.pfInr } });
    await audit(actor, "payroll.bonus", "SalarySlip", id, { bonus: bonus.data });
    revalidatePath("/admin/employees");
    return ok("Bonus saved.");
  });
}

export async function togglePf(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("employees.pf", async () => {
    const actor = await requireStaffAction("employees", "manage");
    const id = String(form.get("id") ?? "");
    const e = await prisma.employee.findUnique({ where: { id } });
    if (!e) return fail("Employee not found.");
    await prisma.employee.update({ where: { id }, data: { pfApplicable: !e.pfApplicable } });
    await audit(actor, "employee.pf", "Employee", id, { pf: !e.pfApplicable });
    revalidatePath("/admin/employees");
    return ok(e.pfApplicable ? "PF off for future slips." : "PF on for future slips.");
  });
}
