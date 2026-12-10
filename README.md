# ScanStock

Landing page and live demo for ScanStock: a QR code under each item lets customers check stock, reserve or ask the shop a question.

- `public/index.html`: landing page (FR, EN, DE, PT)
- `public/demo.html`: interactive demo
- `functions/api/signup.js`: saves early-access sign-ups to the `SIGNUPS` KV storage
- `.github/workflows/deploy.yml`: deploys to Cloudflare Pages on every push to `main`

Needs two repository secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Shop admin

- `/admin` — shops create an account (email + password) and manage items, stock, QR labels, reservations, questions and settings.
- `/i/<id>` — the page a customer sees after scanning an item's QR code.
- Data lives in Cloudflare D1 (`scanstock-db`, see `schema.sql`); item photos in KV (`scanstock-images`).
- Phone notifications use Web Push; keys are created automatically on first use.
- Email alerts start working once a `RESEND_API_KEY` secret (and optionally `MAIL_FROM`) is added to the Pages project.
- Till systems: placeholder only for now (the shop's choice is saved).
