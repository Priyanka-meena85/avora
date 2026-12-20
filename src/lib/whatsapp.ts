/** Digits-only international number for the WhatsApp API. 10-digit numbers are assumed to be Indian (+91). */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

export function whatsappConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_REMINDER_TEMPLATE);
}

/**
 * Send the approved reminder template (WhatsApp only allows business-initiated messages
 * via pre-approved templates). Without credentials this is a logged no-op, like email in dev.
 * Template body variables, in order: {{1}} name, {{2}} trip, {{3}} date.
 */
export async function sendTripReminderWhatsApp(phone: string, vars: [string, string, string]): Promise<boolean> {
  const to = normalizePhone(phone);
  if (!to) return false;
  if (!whatsappConfigured()) {
    if (process.env.NODE_ENV !== "production") console.log(`[whatsapp] not configured — would have sent a trip reminder to ${to.slice(0, 3)}…${to.slice(-2)}`);
    return false;
  }
  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: { name: process.env.WHATSAPP_REMINDER_TEMPLATE, language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "en" }, components: [{ type: "body", parameters: vars.map((text) => ({ type: "text", text })) }] },
    }),
  });
  if (!res.ok) console.error(`[whatsapp] send failed (${res.status})`);
  return res.ok;
}
