import Image from "next/image";
import Link from "next/link";
import { parseRichText, type Inline } from "@/lib/richtext";

function renderInline(nodes: Inline[]): React.ReactNode {
  return nodes.map((n, i) => {
    if (n.t === "text") return n.v;
    if (n.t === "b") return <strong key={i}>{renderInline(n.c)}</strong>;
    if (n.t === "i") return <em key={i}>{renderInline(n.c)}</em>;
    return n.href.startsWith("/") ? (
      <Link key={i} href={n.href} className="text-forest underline">{renderInline(n.c)}</Link>
    ) : (
      <a key={i} href={n.href} rel="noopener noreferrer nofollow" target="_blank" className="text-forest underline">{renderInline(n.c)}</a>
    );
  });
}

export default function RichText({ source }: { source: string }) {
  return (
    <div className="flex flex-col gap-5 leading-relaxed text-charcoal/80">
      {parseRichText(source).map((b, i) => {
        switch (b.t) {
          case "h":
            return b.level === 2 ? <h2 key={i} className="font-display mt-4 text-2xl font-semibold text-forest">{renderInline(b.c)}</h2> : <h3 key={i} className="font-display mt-2 text-xl font-semibold text-forest">{renderInline(b.c)}</h3>;
          case "ul":
            return <ul key={i} className="list-disc pl-6">{b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ul>;
          case "ol":
            return <ol key={i} className="list-decimal pl-6">{b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ol>;
          case "quote":
            return <blockquote key={i} className="border-l-2 border-gold pl-4 italic">{renderInline(b.c)}</blockquote>;
          case "img":
            return <div key={i} className="relative aspect-[16/9] overflow-hidden rounded-sm"><Image src={b.src} alt={b.alt} fill sizes="(min-width: 768px) 42rem, 100vw" className="object-cover" /></div>;
          default:
            return <p key={i}>{renderInline(b.c)}</p>;
        }
      })}
    </div>
  );
}
