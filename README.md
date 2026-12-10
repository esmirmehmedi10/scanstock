# ScanStock

Landing page and live demo for ScanStock: a QR code under each item lets customers check stock, reserve or ask the shop a question.

- `public/index.html`: landing page (FR, EN, DE, PT)
- `public/demo.html`: interactive demo
- `functions/api/signup.js`: saves early-access sign-ups to the `SIGNUPS` KV storage
- `.github/workflows/deploy.yml`: deploys to Cloudflare Pages on every push to `main`

Needs two repository secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
