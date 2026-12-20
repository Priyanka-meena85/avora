import Link from "next/link";
import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-sm border border-charcoal/15 bg-white px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none";
export const labelCls =
  "flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50";
export const btnCls =
  "rounded-sm bg-forest px-5 py-2.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-forest-light";
export const btnGhostCls =
  "rounded-sm border border-forest px-4 py-2 text-sm font-medium text-forest hover:bg-forest hover:text-white";

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(d);
export const fmtDateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(d);

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-sm text-charcoal/60">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-sm border border-charcoal/10 bg-white p-5 ${className}`}>
      {title && <h2 className="mb-3 font-display text-lg font-semibold text-forest">{title}</h2>}
      {children}
    </section>
  );
}

const BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  new: "bg-sky-100 text-sky-800",
  draft: "bg-charcoal/10 text-charcoal/70",
  sent: "bg-sky-100 text-sky-800",
  requested: "bg-amber-100 text-amber-800",
  open: "bg-amber-100 text-amber-800",
  in_progress: "bg-sky-100 text-sky-800",
  upcoming: "bg-sky-100 text-sky-800",
  ongoing: "bg-emerald-100 text-emerald-800",
  confirmed: "bg-emerald-100 text-emerald-800",
  verified: "bg-emerald-100 text-emerald-800",
  accepted: "bg-emerald-100 text-emerald-800",
  approved: "bg-emerald-100 text-emerald-800",
  processed: "bg-emerald-100 text-emerald-800",
  done: "bg-emerald-100 text-emerald-800",
  completed: "bg-emerald-100 text-emerald-800",
  won: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-700",
  rejected: "bg-red-100 text-red-700",
  failed: "bg-red-100 text-red-700",
  expired: "bg-red-100 text-red-700",
  lost: "bg-red-100 text-red-700",
};

export function Badge({ value }: { value: string }) {
  return (
    <span className={`inline-block rounded-sm px-2 py-0.5 text-xs font-semibold capitalize ${BADGE[value] ?? "bg-charcoal/10 text-charcoal/70"}`}>
      {value.replace("_", " ")}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-sm border border-charcoal/10 bg-white p-6 text-center text-sm text-charcoal/50">{children}</p>;
}

export function Pagination({ page, pageSize, total, params }: { page: number; pageSize: number; total: number; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(p));
    return `?${sp.toString()}`;
  };
  return (
    <div className="flex items-center justify-between text-sm text-charcoal/60">
      <span>
        Page {page} of {pages} · {total} records
      </span>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className={btnGhostCls}>Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className={btnGhostCls}>Next</Link>}
      </div>
    </div>
  );
}

export function parsePage(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? Math.min(n, 10_000) : 1;
}

/** File download link (a route handler, not a page, so a plain anchor is correct). */
export function ExportLink({ type, label }: { type: string; label: string }) {
  return (
    <a href={`/admin/export/${type}`} download className={btnGhostCls}>
      {label}
    </a>
  );
}
