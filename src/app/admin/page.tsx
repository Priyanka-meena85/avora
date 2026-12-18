import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Container from "@/components/ui/Container";

export const metadata: Metadata = { title: "Admin" };

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!session.user.isAdmin) redirect("/");

  const [enquiries, subscribers] = await Promise.all([
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  return (
    <div className="bg-ivory pt-32 pb-20">
      <Container className="flex flex-col gap-12">
        <div>
          <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold">
            Admin
          </span>
          <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">
            Leads &amp; Subscribers
          </h1>
          <p className="mt-2 text-sm text-charcoal/60">
            Signed in as {session.user.email}. {enquiries.length} enquiries,{" "}
            {subscribers.length} newsletter subscribers shown (most recent 100 each).
          </p>
        </div>

        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold text-forest">Enquiries</h2>
          <div className="overflow-x-auto rounded-sm border border-charcoal/10 bg-white">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/50">
                  <th className="px-4 py-3">Received</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Message</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-charcoal/50">
                      No enquiries yet.
                    </td>
                  </tr>
                ) : (
                  enquiries.map((e) => (
                    <tr key={e.id} className="border-b border-charcoal/5 align-top">
                      <td className="whitespace-nowrap px-4 py-3 text-charcoal/60">
                        {formatDate(e.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {e.source === "contact" ? "Contact" : "Trip Planner"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">{e.name}</td>
                      <td className="whitespace-nowrap px-4 py-3">{e.email}</td>
                      <td className="whitespace-nowrap px-4 py-3">{e.phone ?? "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3">{e.destination ?? "—"}</td>
                      <td className="max-w-xs px-4 py-3 text-charcoal/70">{e.message ?? "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold text-forest">
            Newsletter Subscribers
          </h2>
          <div className="overflow-x-auto rounded-sm border border-charcoal/10 bg-white">
            <table className="w-full min-w-[400px] text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/50">
                  <th className="px-4 py-3">Subscribed</th>
                  <th className="px-4 py-3">Email</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-6 text-center text-charcoal/50">
                      No subscribers yet.
                    </td>
                  </tr>
                ) : (
                  subscribers.map((s) => (
                    <tr key={s.id} className="border-b border-charcoal/5">
                      <td className="whitespace-nowrap px-4 py-3 text-charcoal/60">
                        {formatDate(s.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">{s.email}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </Container>
    </div>
  );
}
