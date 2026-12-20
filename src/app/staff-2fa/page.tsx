import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Container from "@/components/ui/Container";
import CodeForm from "./CodeForm";

export const metadata: Metadata = { title: "Two-factor check", robots: { index: false } };

export default async function StaffTwoFactor() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return (
    <div className="bg-ivory pt-36 pb-24">
      <Container className="max-w-md">
        <h1 className="font-display text-3xl font-medium text-forest">Enter your code</h1>
        <p className="mt-2 text-sm text-charcoal/60">Open your authenticator app and enter the 6-digit code (or a recovery code) to continue to the admin panel.</p>
        <CodeForm />
      </Container>
    </div>
  );
}
