import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getCatalog } from "@/lib/catalog";
import { toIsoDate } from "@/lib/departures";
import DepartureForm from "@/components/admin/DepartureForm";
import { deleteDeparture } from "./actions";

export const metadata: Metadata = { title: "Admin · Departures" };

const fmt = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function DeparturesAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string }>;
}) {
  const { packages, getPackageBySlug } = await getCatalog();
  const staff = await requireStaffPage("departures", "view");
  const canManage = can(staff.role, "departures", "manage");

  const { package: requested } = await searchParams;
  const pkg = (requested && getPackageBySlug(requested)) || packages[0];

  const departures = await prisma.departure.findMany({
    where: { packageSlug: pkg.slug },
    orderBy: { date: "asc" },
  });
  const today = toIsoDate(new Date());

  return (
    <div className="flex flex-col gap-10">
        <div>
          <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">
            Departure dates
          </h1>
          <p className="mt-2 text-sm text-charcoal/70">
            Choose the exact days travellers can book. Packages with dates here show a date picker
            on their page; packages without any fall back to a free date field.
          </p>
        </div>

        <form className="flex max-w-xl flex-col gap-1" method="get">
          <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
            Package
          </label>
          <div className="flex gap-2">
            <select
              name="package"
              defaultValue={pkg.slug}
              className="w-full rounded-sm border border-charcoal/15 bg-white px-3 py-2 text-sm"
            >
              {packages.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.title} ({p.destinationName})
                </option>
              ))}
            </select>
            <button className="rounded-sm border border-forest px-4 py-2 text-sm font-medium text-forest hover:bg-forest hover:text-white">
              Open
            </button>
          </div>
        </form>

        <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
          {canManage ? (
            <DepartureForm selectedSlug={pkg.slug} />
          ) : (
            <p className="rounded-sm border border-charcoal/10 bg-white p-6 text-sm text-charcoal/70">
              You have view-only access to departure dates.
            </p>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-xl font-semibold text-forest">
              Scheduled for {pkg.title}{" "}
              <span className="text-sm font-normal text-charcoal/70">({departures.length})</span>
            </h2>
            <div className="max-h-[520px] overflow-y-auto rounded-sm border border-charcoal/10 bg-white">
              {departures.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-charcoal/70">No dates yet.</p>
              ) : (
                <ul className="divide-y divide-charcoal/5 text-sm">
                  {departures.map((d) => {
                    const iso = toIsoDate(d.date);
                    return (
                      <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className={iso < today ? "text-charcoal/70" : ""}>
                          <span className="font-medium">{fmt.format(d.date)}</span>
                          <span className="ml-3 text-xs text-charcoal/70">
                            {d.seats ? `${d.seats} seats` : "No seat limit"}
                            {d.priceInr ? ` · ₹${d.priceInr.toLocaleString("en-IN")}` : ""}
                            {iso < today ? " · past" : ""}
                          </span>
                        </div>
                        {canManage && (
                          <form action={deleteDeparture}>
                            <input type="hidden" name="id" value={d.id} />
                            <button className="text-xs font-medium text-red-600 hover:underline">
                              Remove
                            </button>
                          </form>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
    </div>
  );
}
