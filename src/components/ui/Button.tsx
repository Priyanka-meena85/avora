import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const sweepColor: Record<Variant, string> = {
  primary: "bg-gold",
  secondary: "bg-white",
  ghost: "bg-forest/5",
};

const variantClasses: Record<Variant, string> = {
  primary: "bg-forest text-white border border-forest hover:text-charcoal",
  secondary: "bg-transparent text-white border border-white/70 hover:text-forest",
  ghost: "bg-transparent text-forest border border-forest/30 hover:border-forest",
};

const baseClasses =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-sm px-7 py-3.5 text-[13px] font-semibold tracking-[0.08em] uppercase transition-colors duration-300 active:scale-[0.97]";

function Sweep({ variant }: { variant: Variant }) {
  return (
    <span
      className={`absolute inset-0 origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100 ${sweepColor[variant]}`}
    />
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  onClick,
  loading = false,
  showArrow = false,
  disabled = false,
}: {
  children: ReactNode;
  variant?: Variant;
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  loading?: boolean;
  showArrow?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseClasses} ${variantClasses[variant]} ${className} disabled:cursor-not-allowed disabled:opacity-70`}
    >
      <Sweep variant={variant} />
      <span className="relative flex items-center gap-2">
        {loading && <Loader2 size={15} className="animate-spin" />}
        {children}
        {showArrow && !loading && (
          <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
        )}
      </span>
    </button>
  );
}

export function ButtonLink({
  children,
  href,
  variant = "primary",
  className = "",
  showArrow = false,
}: {
  children: ReactNode;
  href: string;
  variant?: Variant;
  className?: string;
  showArrow?: boolean;
}) {
  return (
    <Link href={href} className={`${baseClasses} ${variantClasses[variant]} ${className}`}>
      <Sweep variant={variant} />
      <span className="relative flex items-center gap-2">
        {children}
        {showArrow && (
          <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
        )}
      </span>
    </Link>
  );
}
