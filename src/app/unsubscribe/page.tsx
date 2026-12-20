import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import { unsubscribe } from "./actions";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token = "", done } = await searchParams;
  return (
    <div className="bg-ivory pt-36 pb-24">
      <Container className="max-w-lg">
        <h1 className="font-display text-3xl font-medium text-forest">Unsubscribe</h1>
        {done ? (
          <p className="mt-4 text-sm text-charcoal/70">You&apos;ve been unsubscribed and won&apos;t receive our newsletter any more.</p>
        ) : (
          // A confirm button (POST) rather than a bare link, so email scanners that prefetch links can't unsubscribe people.
          <form action={unsubscribe} className="mt-4 flex flex-col gap-4">
            <p className="text-sm text-charcoal/70">Stop receiving our newsletter at this address?</p>
            <input type="hidden" name="token" value={token} />
            <button className="w-fit rounded-sm bg-forest px-6 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-forest-light">Yes, unsubscribe me</button>
          </form>
        )}
      </Container>
    </div>
  );
}
