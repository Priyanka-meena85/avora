import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T,>(fn: T) => fn }));
import { parseInline, parseRichText } from "./richtext";

describe("rich text", () => {
  it("parses headings, lists, quotes and paragraphs", () => {
    const b = parseRichText("## Title\n\nHello **world**\n\n- a\n- b\n\n1. one\n2. two\n\n> quoted");
    expect(b.map((x) => x.t)).toEqual(["h", "p", "ul", "ol", "quote"]);
  });
  it("drops javascript: and data: links but keeps the text", () => {
    const n = parseInline("[click](javascript:alert(1)) and [ok](https://x.test) and [rel](/a)");
    expect(n.filter((x) => x.t === "a").map((x) => (x as { href: string }).href)).toEqual(["https://x.test", "/a"]);
    expect(JSON.stringify(n)).not.toContain("javascript");
  });
  it("only allows images from our library or Unsplash", () => {
    expect(parseRichText("![x](https://evil.test/a.png)")).toEqual([]);
    expect(parseRichText("![x](/api/media/abc123def456)")).toHaveLength(1);
  });
  it("never produces raw HTML (tags stay as text)", () => {
    const b = parseRichText("<script>alert(1)</script>");
    expect(b[0]).toEqual({ t: "p", c: [{ t: "text", v: "<script>alert(1)</script>" }] });
  });
});
