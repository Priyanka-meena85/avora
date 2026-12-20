import { Resend } from "resend";
import { siteConfig } from "@/config/site";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/**
 * Sends a transactional email via Resend when RESEND_API_KEY is configured.
 * Without it (e.g. local development with no email provider set up yet), the
 * email is logged to the console instead of silently dropped or crashing the
 * request — the app stays usable end-to-end without an email account.
 */
export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  if (!resend) {
    if (process.env.NODE_ENV === "production") {
      // Never print message bodies (they contain sign-in and reset links) into production logs.
      console.error("[email] RESEND_API_KEY is not set: an email could not be sent.");
      return;
    }
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const text = html
      .replace(/<a[^>]*href="([^"]+)"[^>]*>.*?<\/a>/gi, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    console.log(
      `[email] RESEND_API_KEY not set — would have sent to ${to}:\n  Subject: ${subject}\n  ${text}` +
        (links.length ? `\n  Link(s): ${links.join(", ")}` : ""),
    );
    return;
  }

  const { error } = await resend.emails.send({
    from: `${siteConfig.name} <onboarding@resend.dev>`,
    to,
    subject,
    html,
  });

  if (error) {
    console.error("[email] send failed:", error);
    throw new Error("Failed to send email");
  }
}
