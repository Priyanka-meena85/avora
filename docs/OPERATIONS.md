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
