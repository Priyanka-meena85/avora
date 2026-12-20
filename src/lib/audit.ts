import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

/** Best-effort audit write: a logging failure never breaks the action itself. */
export async function audit(
  actor: { id?: string | null; email: string },
  action: string,
  entityType: string,
  entityId?: string | null,
  metadata?: Prisma.InputJsonValue,
) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: actor.id ?? null,
        userEmail: actor.email,
        action,
        entityType,
        entityId: entityId ?? null,
        metadata,
      },
    });
  } catch (error) {
    console.error("[audit] write failed:", error);
  }
}
