import { prisma } from "@/lib/prisma";

export interface DepartureOption {
  id: string;
  /** Calendar day as YYYY-MM-DD. */
  date: string;
  seats: number | null;
  priceInr: number | null;
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function toDbDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** All dates between from and to (inclusive) that fall on one of the given weekdays (0 = Sunday). */
export function datesForWeekdays(from: string, to: string, weekdays: number[], max = 366): string[] {
  const out: string[] = [];
  const end = toDbDate(to).getTime();
  for (
    let t = toDbDate(from).getTime();
    t <= end && out.length < max;
    t += 24 * 60 * 60 * 1000
  ) {
    const d = new Date(t);
    if (weekdays.includes(d.getUTCDay())) out.push(toIsoDate(d));
  }
  return out;
}

/** Upcoming departures for a package. Returns [] if the database is unavailable. */
export async function getUpcomingDepartures(packageSlug: string): Promise<DepartureOption[]> {
  try {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const rows = await prisma.departure.findMany({
      where: { packageSlug, date: { gte: today } },
      orderBy: { date: "asc" },
    });
    return rows.map((r) => ({
      id: r.id,
      date: toIsoDate(r.date),
      seats: r.seats,
      priceInr: r.priceInr,
    }));
  } catch (error) {
    console.error("[departures] load failed:", error);
    return [];
  }
}
