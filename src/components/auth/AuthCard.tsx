import { ReactNode } from "react";

export default function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="flex min-h-[80vh] items-center justify-center bg-ivory px-6 py-24">
      <div className="w-full max-w-md rounded-sm border border-charcoal/10 bg-white p-8 shadow-sm md:p-10">
        <h1 className="font-display text-3xl font-medium text-forest">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-charcoal/65">{subtitle}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-charcoal/65">{footer}</div>}
      </div>
    </section>
  );
}
