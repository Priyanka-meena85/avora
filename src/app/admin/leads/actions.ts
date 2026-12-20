"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["new", "contacted", "quoted", "won", "lost"]),
  followUpDate: z.string().refine((v) => v === "" || isIsoDate(v), "Invalid date."),
  internalNote: z.string().trim().max(2000),
  assignedToId: z.string(),
});

export async function updateLead(form: FormData): Promise<void> {
  const actor = await requireStaffAction("leads", "manage");
  const data = schema.parse({
    id: form.get("id") ?? "",
    status: form.get("status") ?? "",
    followUpDate: form.get("followUpDate") ?? "",
    internalNote: form.get("internalNote") ?? "",
    assignedToId: form.get("assignedToId") ?? "",
  });

  // Only active staff can be assigned a lead.
  if (data.assignedToId) {
    const assignee = await prisma.user.findFirst({
      where: { id: data.assignedToId, isAdmin: true, role: { in: ["super_admin", "sales"] } },
      select: { id: true },
    });
    if (!assignee) throw new Error("Invalid assignee.");
  }

  const before = await prisma.enquiry.findUnique({ where: { id: data.id } });
  if (!before) return;

  await prisma.enquiry.update({
    where: { id: data.id },
    data: {
      status: data.status,
      followUpDate: data.followUpDate ? toDbDate(data.followUpDate) : null,
      internalNote: data.internalNote || null,
      assignedToId: data.assignedToId || null,
    },
  });
  await audit(actor, "lead.update", "Enquiry", data.id, {
    status: [before.status, data.status],
    assignedToId: [before.assignedToId, data.assignedToId || null],
  });
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}
