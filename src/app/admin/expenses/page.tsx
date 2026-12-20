import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import ActionForm from "@/components/admin/ActionForm";
import { Card, Empty, PageHeader, Pagination, fmtDate, inr, inputCls, labelCls, parsePage } from "@/components/admin/ui";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { addExpense, deleteExpense } from "./actions";

export const metadata: Metadata = { title: "Expenses" };
const PAGE_SIZE = 25;

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireStaffPage("expenses", "manage");
  const page = parsePage((await searchParams).page);
  const where = { deletedAt: null };
  const [rows, total, sum, vendors] = await Promise.all([
    prisma.expense.findMany({ where, orderBy: { date: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { vendor: { select: { name: true } } } }),
    prisma.expense.count({ where }),
    prisma.expense.aggregate({ _sum: { amountInr: true }, where }),
    prisma.vendor.findMany({ where: { deletedAt: null, active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Expenses" description={`Total recorded: ${inr(sum._sum.amountInr ?? 0)}`} />
      <Card title="Add expense">
        <ActionForm action={addExpense} submitLabel="Add expense" className="grid gap-3 sm:grid-cols-3">
          <label className={labelCls}>Category<select name="category" className={inputCls}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className={labelCls}>Amount (₹)<input name="amountInr" type="number" min={1} required className={inputCls} /></label>
          <label className={labelCls}>Date<input name="date" type="date" defaultValue={today} required className={inputCls} /></label>
          <label className={labelCls}>Vendor (optional)<select name="vendorId" className={inputCls}><option value="">—</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
          <label className={`${labelCls} sm:col-span-2`}>Description<input name="description" className={inputCls} /></label>
        </ActionForm>
      </Card>
      {rows.length === 0 ? <Empty>No expenses yet.</Empty> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/70"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Details</th><th className="px-4 py-3">Amount</th><th /></tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={e.id} className="border-b border-charcoal/5">
                <td className="px-4 py-3 text-charcoal/70">{fmtDate(e.date)}</td><td className="px-4 py-3">{e.category}</td>
                <td className="px-4 py-3 text-charcoal/70">{[e.vendor?.name, e.description].filter(Boolean).join(" · ")}</td>
                <td className="px-4 py-3">{inr(e.amountInr)}</td>
                <td className="px-4 py-3"><ActionForm action={deleteExpense} submitLabel="Remove" confirm="Remove this expense?" buttonClassName="text-xs font-medium text-red-600 hover:underline"><input type="hidden" name="id" value={e.id} /></ActionForm></td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{}} />
    </div>
  );
}
