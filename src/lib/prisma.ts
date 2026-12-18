import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Prefer the pooled endpoint for application traffic — serverless functions scale
// out horizontally, and the direct endpoint has a low connection cap. `max: 1` keeps
// each function instance to a single connection; the pooler handles fan-out.
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL,
  max: 1,
});

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
