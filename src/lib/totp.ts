import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buf: Buffer): string {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(s: string): Buffer {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const ch of s.replace(/=+$/, "").toUpperCase()) {
    const i = ALPHABET.indexOf(ch);
    if (i < 0) throw new Error("Invalid base32");
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export const generateSecret = () => base32Encode(randomBytes(20));

/** RFC 6238 TOTP (SHA-1, 30 s, 6 digits). */
export function totpAt(secretB32: string, timeMs: number): string {
  const counter = Math.floor(timeMs / 1000 / 30);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", base32Decode(secretB32)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const code = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000;
  return String(code).padStart(6, "0");
}

/** Accepts the current code and one step either side (clock drift). */
export function verifyTotp(secretB32: string, code: string, nowMs = Date.now()): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  let match = false;
  for (const drift of [-1, 0, 1]) {
    const expected = Buffer.from(totpAt(secretB32, nowMs + drift * 30000));
    if (timingSafeEqual(expected, Buffer.from(code))) match = true;
  }
  return match;
}

export const otpauthUri = (email: string, secret: string) => `otpauth://totp/Avora:${encodeURIComponent(email)}?secret=${secret}&issuer=Avora`;

// --- Secret at rest: AES-256-GCM, key derived from AUTH_SECRET -------------------------------
const key = () => createHash("sha256").update(`totp:${process.env.AUTH_SECRET ?? ""}`).digest();

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}

export function decryptSecret(stored: string): string {
  const [iv, tag, enc] = stored.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}

// --- "2FA passed" cookie: userId.expiry.HMAC, bound to the user and signed with AUTH_SECRET ----
const sign = (data: string) => createHmac("sha256", key()).update(data).digest("hex");

export function makeStepCookie(userId: string, ttlMs = 12 * 3600 * 1000, now = Date.now()): string {
  const body = `${userId}.${now + ttlMs}`;
  return `${body}.${sign(body)}`;
}

export function checkStepCookie(value: string | undefined, userId: string, now = Date.now()): boolean {
  if (!value) return false;
  const i = value.lastIndexOf(".");
  if (i < 0) return false;
  const body = value.slice(0, i);
  const mac = value.slice(i + 1);
  const expected = sign(body);
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return false;
  const [uid, exp] = body.split(".");
  return uid === userId && Number(exp) > now;
}

// --- Recovery codes: single-use, stored only as SHA-256 hashes --------------------------------
export const hashRecovery = (code: string) => createHash("sha256").update(code.trim().toLowerCase().replace(/[^a-z0-9]/g, "")).digest("hex");

export function generateRecoveryCodes(n = 8): { codes: string[]; hashes: string[] } {
  const codes = Array.from({ length: n }, () => {
    const h = randomBytes(5).toString("hex");
    return `${h.slice(0, 5)}-${h.slice(5)}`;
  });
  return { codes, hashes: codes.map(hashRecovery) };
}

/** Returns the remaining hashes if `input` matched one (consuming it), otherwise null. */
export function consumeRecovery(hashes: string[], input: string): string[] | null {
  const h = hashRecovery(input);
  const i = hashes.indexOf(h);
  if (i < 0) return null;
  return hashes.filter((_, j) => j !== i);
}
