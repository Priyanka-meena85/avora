"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAction } from "@/lib/admin-guard";
import { guarded, ok, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";

export async function markAllRead(): Promise<ActionResult> {
  return guarded("notifications.read", async () => {
    const staff = await requireStaffAction("notifications", "view");
    await prisma.notification.updateMany({ where: { userId: staff.id, readAt: null }, data: { readAt: new Date() } });
    revalidatePath("/admin", "layout");
    return ok("All caught up.");
  });
}
