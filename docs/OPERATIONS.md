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
