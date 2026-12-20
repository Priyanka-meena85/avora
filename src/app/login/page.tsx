import type { Metadata } from "next";
import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Login", description: "Sign in to Avora to view your bookings, pay online, track quotations and manage your traveller details.", robots: { index: false, follow: true } };

export default function LoginPage() {
  return (
    <AuthCard
      title="Sign In"
      subtitle="Access your bookings, saved packages and profile."
      footer={
        <>
          Don&rsquo;t have an account?{" "}
          <Link href="/register" className="font-semibold text-forest hover:underline">
            Create one
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthCard>
  );
}
