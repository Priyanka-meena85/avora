import { describe, expect, it } from "vitest";
import { sameOrigin } from "./csrf";

const req = (headers: Record<string, string>) => new Request("https://shop.test/api/x", { method: "POST", headers });

describe("sameOrigin", () => {
  it("allows same-site and header-less requests, blocks cross-site and malformed origins", () => {
    expect(sameOrigin(req({ origin: "https://shop.test", host: "shop.test" }))).toBe(true);
    expect(sameOrigin(req({ host: "shop.test" }))).toBe(true);
    expect(sameOrigin(req({ origin: "https://evil.test", host: "shop.test" }))).toBe(false);
    expect(sameOrigin(req({ origin: "null", host: "shop.test" }))).toBe(false);
  });
});
