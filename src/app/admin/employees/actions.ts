"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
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
