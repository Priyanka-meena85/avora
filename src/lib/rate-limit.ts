import { prisma } from "@/lib/prisma";

/**
 * Sliding-window rate limiter backed by the database, so it works correctly
 * across multiple serverless function instances (an in-memory counter would
 * reset per cold start and not be shared between concurrent instances).
 *
 * Returns true when the request should be allowed, false when the limit for
 * `key` within `windowMs` has been reached.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const windowStart = new Date(Date.now() - windowMs);

  const [count] = await prisma.$transaction([
    prisma.rateLimitHit.count({ where: { key, createdAt: { gte: windowStart } } }),
  ]);

  if (count >= limit) return false;

  await prisma.rateLimitHit.create({ data: { key } });

  // Best-effort cleanup of old hits for this key so the table doesn't grow
  // unbounded. Not awaited-critical — failures here don't affect the result.
  prisma.rateLimitHit
    .deleteMany({ where: { key, createdAt: { lt: windowStart } } })
    .catch(() => {});

  return true;
}

/** Best-effort client IP extraction behind a proxy (Vercel sets x-forwarded-for). */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
