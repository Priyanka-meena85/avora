import { describe, expect, it } from "vitest";
import { campaignHtml } from "./campaign";

describe("campaignHtml", () => {
  it("escapes markup in the body so staff can't inject scripts", () => {
    const html = campaignHtml('Hi <script>alert(1)</script> & "you"', "https://x.test/unsubscribe?token=abc");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("keeps paragraphs and always includes an unsubscribe link", () => {
    const html = campaignHtml("One\ntwo\n\nThree", "https://x.test/u?token=t");
    expect(html).toContain("<p>One<br>two</p><p>Three</p>");
    expect(html).toContain('href="https://x.test/u?token=t"');
  });
});
