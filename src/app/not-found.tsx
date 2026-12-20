import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center gap-6 bg-ivory px-6 text-center">
      <span className="font-display text-7xl font-medium text-gold-deep">404</span>
      <h1 className="font-display text-3xl font-medium text-forest">
        This Journey Doesn&rsquo;t Exist
      </h1>
      <p className="max-w-md text-charcoal/70">
        The page you&rsquo;re looking for may have moved or is yet to be built. Let&rsquo;s get
        you back on track.
      </p>
      <ButtonLink href="/">Return Home</ButtonLink>
    </section>
  );
}
