import type { Metadata } from "next";
import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Register", description: "Create a free Avora account to book tours online, save packages and manage your trips and travel documents.", robots: { index: false, follow: true } };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create Account"
      subtitle="Save packages, track bookings and check out faster."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-forest hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
