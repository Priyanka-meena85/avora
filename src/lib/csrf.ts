/**
 * CSRF defence for cookie-authenticated API routes (defence in depth on top of SameSite=Lax cookies):
 * a browser always sends an Origin header on cross-site POSTs, so if it is present it must be this site.
 * Requests without Origin (server-to-server, curl) carry no ambient cookies from a victim's browser.
 * Server actions get the same protection from Next.js itself.
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
