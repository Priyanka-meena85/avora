# Operations

## Environment
See `.env.example`. Server-only secrets (never `NEXT_PUBLIC_*`): `DATABASE_URL`, `AUTH_SECRET`, `RAZORPAY_*`, `CRON_SECRET`, `WHATSAPP_TOKEN`.

## Scheduled jobs
`vercel.json` runs `/api/cron/daily` at 03:30 UTC. It expires old quotations, sends 3-day trip reminders (email + WhatsApp if configured), raises overdue-follow-up and visa-expiry notifications. The route returns 503 until `CRON_SECRET` is set and 401 without the matching Bearer token.

## Monitoring
`GET /api/health` returns 200 when the database is reachable, 503 otherwise. Point an uptime monitor (UptimeRobot, Better Stack) at it. Vercel Analytics/Speed Insights are already installed.

## Backups & recovery
Data (including visa documents, which are stored in Postgres) lives in the hosted Postgres. Enable the provider's automated backups / point-in-time recovery and test a restore at least quarterly. Ad-hoc dump: `pg_dump "$DATABASE_URL" -Fc -f backup.dump`; restore into an empty database with `pg_restore -d <url> backup.dump`. Keep dumps encrypted: they contain passport scans.

## Private documents
Uploads are limited to PDF/JPG/PNG up to 4 MB (type checked by file signature) and are only served through `/api/v1/documents/:id` to authorised staff or the owning customer. Each upload, download and delete is audit-logged. For high volume, move bytes to private object storage (S3/R2 with signed URLs) and keep the same route.

## Not covered by code
Razorpay live keys, WhatsApp template approval, Cloudinary/Maps (the site uses static images and no maps), 2FA, and a full external penetration test.

## Two-factor for staff
Staff can turn on authenticator-app 2FA at Admin → Security. Set `REQUIRE_ADMIN_2FA=true` to force every staff account to enrol before using the admin panel. The TOTP secret is encrypted at rest with a key derived from `AUTH_SECRET`, so **rotating `AUTH_SECRET` disables everyone's 2FA** (they would need to be reset in the database).

## Packages, journal and media
Packages and journal posts are edited in the admin (Packages / Journal posts). Built-in packages in `src/lib/demo-data.ts` act as the default catalog and can be overridden or hidden; new packages are stored in the database. Uploaded images live in the `Media` table and are served publicly at `/api/media/:id`.

## SEO and analytics setup (you do these once)
1. Set `NEXT_PUBLIC_SITE_URL` to your real domain in Vercel (sitemap, robots, share links and `llms.txt` all use it).
2. **Google Search Console:** add the property, copy the verification token into `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, redeploy, verify, then submit `https://your-domain/sitemap.xml`.
3. **Bing Webmaster Tools:** same with `NEXT_PUBLIC_BING_SITE_VERIFICATION` (or import the site from Search Console).
4. **Microsoft Clarity:** create a project and set `NEXT_PUBLIC_CLARITY_ID`. It only loads after a visitor accepts cookies.
5. Check share previews with the LinkedIn Post Inspector and the Facebook Sharing Debugger (WhatsApp uses the same Open Graph tags).
`/llms.txt` is generated from the live catalog. It is a proposed convention to help AI tools find your pages; it does not guarantee they cite you.

## Security checklist status
- Injection: Prisma parameterised queries (the few raw queries use tagged templates); input validated with zod; no raw HTML rendering (rich text is parsed to safe elements, JSON-LD escapes `<`).
- CSRF: SameSite cookies, Next.js server-action origin checks, and an Origin check on cookie-authenticated API routes (`src/lib/csrf.ts`). Webhooks use signatures instead.
- Uploads: type detected from file bytes (PDF/JPG/PNG only), size limits, served with `nosniff` and a sandbox CSP, documents private. There is no antivirus scan; add one (e.g. ClamAV or a scanning API) if you accept files from the public at scale.
- SSRF: the server only fetches fixed hosts (Razorpay, WhatsApp, exchange rates); no user-supplied URL is ever fetched.
- Access control: every customer query is scoped by `customerId`, every staff action re-checks permissions in the database, optional 2FA.
- Secrets: all keys are server-side env vars; sessions are HttpOnly cookies (the only localStorage values are the cookie-consent flag, currency and a referral code).
- Config: no CORS headers (same-origin only), HSTS, CSP, no source maps or `X-Powered-By` in production, production logs never print emails or links.
- Dependencies: `npm audit` reports 3 high findings, all in the Prisma CLI's own toolchain (`effect` via `@prisma/config`), not in the running server. The only automatic fix downgrades Prisma to 6, so leave it until Prisma ships a patched 7.x. Re-run `npm audit` periodically.
- Supabase RLS does not apply: this project uses Prisma on Postgres, with access control in server code.
