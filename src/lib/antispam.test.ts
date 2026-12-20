import { afterEach, describe, expect, it, vi } from "vitest";
import { checkSpam } from "./antispam";

afterEach(() => {
  delete process.env.TURNSTILE_SECRET_KEY;
  vi.unstubAllGlobals();
});

describe("checkSpam", () => {
  const now = 1_700_000_000_000;
  it("passes a normal human submission", async () => {
    expect(await checkSpam({ website: "", _t: String(now - 8000) }, "1.1.1.1", now)).toBe("ok");
    expect(await checkSpam({}, "1.1.1.1", now)).toBe("ok");
  });
  it("catches a filled honeypot and instant submissions", async () => {
    expect(await checkSpam({ website: "http://spam" }, "1.1.1.1", now)).toBe("bot");
    expect(await checkSpam({ _t: String(now - 300) }, "1.1.1.1", now)).toBe("too_fast");
  });
  it("requires and verifies a Turnstile token when configured", async () => {
    process.env.TURNSTILE_SECRET_KEY = "s";
    expect(await checkSpam({ _t: String(now - 9000) }, "1.1.1.1", now)).toBe("captcha_failed");
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ success: true }) })));
    expect(await checkSpam({ turnstileToken: "tok" }, "1.1.1.1", now)).toBe("ok");
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ success: false }) })));
    expect(await checkSpam({ turnstileToken: "bad" }, "1.1.1.1", now)).toBe("captcha_failed");
  });
});
