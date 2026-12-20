import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, Empty, PageHeader, fmtDate, inputCls, labelCls } from "@/components/admin/ui";
import { createTask, setTaskStatus } from "./actions";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage() {
  const staff = await requireStaffPage("tasks", "view");
  const [tasks, users] = await Promise.all([
    prisma.task.findMany({ where: staff.role === "super_admin" ? {} : { OR: [{ assignedToId: staff.id }, { createdById: staff.id }] }, orderBy: [{ status: "asc" }, { dueDate: "asc" }], take: 200 }),
    prisma.user.findMany({ where: { isAdmin: true }, select: { id: true, name: true } }),
  ]);
  const name = (id: string) => users.find((u) => u.id === id)?.name ?? "Unknown";
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tasks" description={staff.role === "super_admin" ? "All tasks." : "Tasks assigned to or created by you."} />
      <Card title="New task">
        <ActionForm action={createTask} submitLabel="Create task" className="grid gap-3 sm:grid-cols-4">
          <label className={`${labelCls} sm:col-span-2`}>Title<input name="title" required className={inputCls} /></label>
          <label className={labelCls}>Assign to<select name="assignedToId" defaultValue={staff.id} className={inputCls}>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
          <label className={labelCls}>Due<input name="dueDate" type="date" className={inputCls} /></label>
          <label className={`${labelCls} sm:col-span-4`}>Details<input name="description" className={inputCls} /></label>
        </ActionForm>
      </Card>
      {tasks.length === 0 ? <Empty>No tasks.</Empty> : (
        <Card className="p-0">
          <ul className="divide-y divide-charcoal/5 text-sm">
            {tasks.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span><strong>{t.title}</strong> <span className="text-charcoal/70">→ {name(t.assignedToId)}{t.dueDate ? ` · due ${fmtDate(t.dueDate)}` : ""}</span></span>
                <span className="flex items-center gap-2">
                  <Badge value={t.status} />
                  {(t.status === "open" ? [["in_progress", "Start"], ["done", "Done"]] : t.status === "in_progress" ? [["done", "Done"], ["open", "Reopen"]] : [["open", "Reopen"]]).map(([to, label]) => (
                    <ActionForm key={to} action={setTaskStatus} submitLabel={label} buttonClassName="text-xs font-medium text-forest hover:underline"><input type="hidden" name="id" value={t.id} /><input type="hidden" name="to" value={to} /></ActionForm>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
