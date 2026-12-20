import { isAllowedImageUrl } from "@/lib/catalog";

export type Inline = { t: "text"; v: string } | { t: "b"; c: Inline[] } | { t: "i"; c: Inline[] } | { t: "a"; href: string; c: Inline[] };
export type Block =
  | { t: "h"; level: 2 | 3 | 4; c: Inline[] }
  | { t: "p"; c: Inline[] }
  | { t: "ul" | "ol"; items: Inline[][] }
  | { t: "quote"; c: Inline[] }
  | { t: "img"; src: string; alt: string };

/** Links may only be same-site paths, https URLs or mailto — never javascript:, data: etc. */
export const isSafeHref = (h: string) => (h.startsWith("/") && !h.startsWith("//")) || /^https:\/\//i.test(h) || /^mailto:/i.test(h);

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ t: "text", v: src.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: "b", c: parseInline(m[1]) });
    else if (m[2] !== undefined) out.push({ t: "i", c: parseInline(m[2]) });
    else if (isSafeHref(m[4])) out.push({ t: "a", href: m[4], c: parseInline(m[3]) });
    else out.push({ t: "text", v: m[3] });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ t: "text", v: src.slice(last) });
  return out;
}

/** A small, safe Markdown subset: ## headings, **bold**, *italic*, [links](…), - lists, 1. lists, > quotes, ![alt](image). */
export function parseRichText(src: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of src.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim() !== "");
    if (!lines.length) continue;
    const first = lines[0];
    const h = /^(#{1,3})\s+(.+)$/.exec(first);
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(first.trim());
    if (h && lines.length === 1) blocks.push({ t: "h", level: (h[1].length + 1) as 2 | 3 | 4, c: parseInline(h[2]) });
    else if (img) {
      if (isAllowedImageUrl(img[2])) blocks.push({ t: "img", src: img[2], alt: img[1] });
    } else if (lines.every((l) => /^[-*]\s+/.test(l))) blocks.push({ t: "ul", items: lines.map((l) => parseInline(l.replace(/^[-*]\s+/, ""))) });
    else if (lines.every((l) => /^\d+\.\s+/.test(l))) blocks.push({ t: "ol", items: lines.map((l) => parseInline(l.replace(/^\d+\.\s+/, ""))) });
    else if (lines.every((l) => l.startsWith(">"))) blocks.push({ t: "quote", c: parseInline(lines.map((l) => l.replace(/^>\s?/, "")).join(" ")) });
    else blocks.push({ t: "p", c: parseInline(lines.join(" ")) });
  }
  return blocks;
}
