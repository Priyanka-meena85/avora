import { beforeAll, describe, expect, it } from "vitest";
import { base32Decode, base32Encode, checkStepCookie, decryptSecret, encryptSecret, generateSecret, makeStepCookie, totpAt, verifyTotp } from "./totp";

beforeAll(() => {
  process.env.AUTH_SECRET = "test-secret";
});

describe("TOTP", () => {
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  it("matches the RFC 6238 test vector", () => {
    expect(totpAt(secret, 59_000)).toBe("287082");
    expect(totpAt(secret, 1_111_111_109_000)).toBe("081804");
  });
  it("round-trips base32", () => {
    expect(base32Decode(base32Encode(Buffer.from("hello world"))).toString()).toBe("hello world");
  });
  it("accepts one step of drift but not more, and rejects junk", () => {
    const now = 1_700_000_000_000;
    expect(verifyTotp(secret, totpAt(secret, now), now)).toBe(true);
    expect(verifyTotp(secret, totpAt(secret, now - 30_000), now)).toBe(true);
    expect(verifyTotp(secret, totpAt(secret, now - 120_000), now)).toBe(false);
    expect(verifyTotp(secret, "abcdef", now)).toBe(false);
    expect(verifyTotp(secret, "12345", now)).toBe(false);
  });
});

describe("secret storage and step cookie", () => {
  it("encrypts and decrypts, and tampering fails", () => {
    const s = generateSecret();
    const enc = encryptSecret(s);
    expect(enc).not.toContain(s);
    expect(decryptSecret(enc)).toBe(s);
    expect(() => decryptSecret(enc.slice(0, -4) + "AAAA")).toThrow();
  });
  it("binds the cookie to the user and expiry", () => {
    const now = 1_700_000_000_000;
    const c = makeStepCookie("u1", 1000, now);
    expect(checkStepCookie(c, "u1", now + 500)).toBe(true);
    expect(checkStepCookie(c, "u2", now + 500)).toBe(false);
    expect(checkStepCookie(c, "u1", now + 2000)).toBe(false);
    expect(checkStepCookie(c.replace("u1", "u2"), "u2", now + 500)).toBe(false);
    expect(checkStepCookie(undefined, "u1")).toBe(false);
  });
});

import { consumeRecovery, generateRecoveryCodes } from "./totp";

describe("recovery codes", () => {
  it("are single-use, case/dash-insensitive, and stored hashed", () => {
    const { codes, hashes } = generateRecoveryCodes(3);
    expect(hashes.join("")).not.toContain(codes[0].replace("-", ""));
    const left = consumeRecovery(hashes, codes[1].toUpperCase());
    expect(left).toHaveLength(2);
    expect(consumeRecovery(left!, codes[1])).toBeNull();
    expect(consumeRecovery(hashes, "nope-nope1")).toBeNull();
  });
});
