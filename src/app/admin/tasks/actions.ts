"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(150),
  description: z.string().trim().max(1000).optional(),
  assignedToId: z.string().min(1, "Choose an assignee."),
  dueDate: z.string().refine((v) => v === "" || isIsoDate(v), "Invalid date."),
});

export async function createTask(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("tasks.create", async () => {
    const actor = await requireStaffAction("tasks", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    if (!(await prisma.user.findFirst({ where: { id: d.assignedToId, isAdmin: true } }))) return fail("Assignee must be a staff member.");
    const t = await prisma.task.create({ data: { title: d.title, description: d.description || null, assignedToId: d.assignedToId, createdById: actor.id, dueDate: d.dueDate ? toDbDate(d.dueDate) : null } });
    await audit(actor, "task.create", "Task", t.id);
    revalidatePath("/admin/tasks");
    return ok("Task created.");
  });
}

export async function setTaskStatus(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("tasks.status", async () => {
    const actor = await requireStaffAction("tasks", "manage");
    const id = String(form.get("id") ?? "");
    const to = z.enum(["open", "in_progress", "done"]).safeParse(form.get("to"));
    if (!to.success) return fail("Invalid status.");
    const t = await prisma.task.findUnique({ where: { id } });
    if (!t) return fail("Task not found.");
    // Assignee, creator or a super admin may update a task.
    if (t.assignedToId !== actor.id && t.createdById !== actor.id && actor.role !== "super_admin") return fail("Not authorised.");
    await prisma.task.update({ where: { id }, data: { status: to.data } });
    revalidatePath("/admin/tasks");
    return ok("Updated.");
  });
}
