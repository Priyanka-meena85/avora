import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortal } from "@/lib/customer-portal";
import Container from "@/components/ui/Container";
import AccountNav from "@/components/account/AccountNav";

export const metadata: Metadata = { title: { default: "My account", template: "%s · My account" }, robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const portal = await getPortal();
  if (portal.status === "anon") redirect("/login");

  return (
    <div className="bg-ivory pt-28 pb-20">
      <Container className="flex flex-col gap-8">
        <div>
          <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold-deep">My account</span>
          <h1 className="font-display text-3xl font-medium text-forest md:text-4xl">
            {portal.status === "ok" ? `Hello, ${portal.user.name.split(" ")[0]}` : "Verify your email"}
          </h1>
        </div>
        {portal.status === "unverified" ? (
          <div className="max-w-xl rounded-sm border border-charcoal/10 bg-white p-6 text-sm text-charcoal/75">
            <p>Please confirm your email address ({portal.user.email}) using the link we sent you. Once verified, your bookings, quotations and payments will appear here.</p>
            <p className="mt-3">Can&rsquo;t find it? Check spam, or <Link href="/contact" className="font-semibold text-forest hover:underline">contact us</Link>.</p>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[200px_1fr]">
            <AccountNav />
            <main className="min-w-0">{children}</main>
          </div>
        )}
      </Container>
    </div>
  );
}
