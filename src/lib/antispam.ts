import { z } from "zod";

/** Extra fields every public form sends (see AntiSpamFields). Optional so older clients keep working. */
export const spamShape = {
  website: z.string().max(200).optional(),
  _t: z.string().max(20).optional(),
  turnstileToken: z.string().max(4096).optional(),
};

export type SpamVerdict = "ok" | "bot" | "too_fast" | "captcha_failed";

/**
 * Server-side bot check. A filled honeypot means a bot (callers should pretend success and store nothing).
 * A form submitted within 2 seconds of appearing is also treated as a bot. If TURNSTILE_SECRET_KEY is
 * set, a valid Cloudflare Turnstile token is mandatory.
 */
export async function checkSpam(body: { website?: string; _t?: string; turnstileToken?: string } | null | undefined, ip: string, now = Date.now()): Promise<SpamVerdict> {
  if (body?.website && body.website.trim() !== "") return "bot";
  const started = Number(body?._t);
  if (Number.isFinite(started) && started > 0 && now - started < 2000) return "too_fast";
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (secret) {
    if (!body?.turnstileToken) return "captcha_failed";
    try {
      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret, response: body.turnstileToken, remoteip: ip }),
      });
      const json = (await res.json()) as { success?: boolean };
      if (!json.success) return "captcha_failed";
    } catch {
      return "captcha_failed";
    }
  }
  return "ok";
}
