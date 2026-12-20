import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/permissions";

/** In-app notifications for staff. Never throws: a failed notification must not break the action that caused it. */
export async function notifyUsers(userIds: string[], message: string, href?: string): Promise<void> {
  try {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return;
    await prisma.notification.createMany({ data: ids.map((userId) => ({ userId, message: message.slice(0, 300), href: href ?? null })) });
  } catch (error) {
    console.error("[notify] failed:", error);
  }
}

export async function notifyRoles(roles: Role[], message: string, href?: string): Promise<void> {
  try {
    const users = await prisma.user.findMany({ where: { role: { in: roles }, isAdmin: true }, select: { id: true } });
    await notifyUsers(users.map((u) => u.id), message, href);
  } catch (error) {
    console.error("[notify] failed:", error);
  }
}
