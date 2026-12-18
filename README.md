# UNFOLD

A production-oriented Next.js site for **UNFOLD**, a three-hour self-discovery + networking experience. It includes a focused two-section event landing page, mobile-first registration, Postgres seat inventory, mandatory Razorpay Checkout, signed webhooks, confirmed-booking Google Sheets sync, confirmation email, and a token-protected confirmation page.

## Stack

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4
- Framer Motion with `prefers-reduced-motion` support
- Next.js route handlers, Zod, Postgres (`pg`; works with Supabase Postgres)
- Razorpay Orders API + Checkout.js + raw-body webhook verification
- Google Sheets API using a service-account JWT (no client-secret exposure)
- Resend for confirmation email
- Vitest unit tests and a real Postgres concurrency test script

## Project structure

```text
public/images/          Brand, event, and placeholder photography
scripts/                 Database migration and concurrency test scripts
src/app/                 Pages, legal routes, and API route handlers
src/components/          Brand, landing, registration, motion, and UI components
src/config/              Event and theme configuration
src/db/                  Database schema and access
src/lib/                 Payments, integrations, validation, and server utilities
src/types/               Shared TypeScript types
tests/                   Unit and integration-focused tests
```

## Important launch state

The workspace had no existing brand assets or earlier specification files. The included identity and AI-generated photography are therefore **labelled placeholders**. See `ART_DIRECTION.md`.

`src/config/event.config.ts` intentionally defaults date, venue, fee, seat count and host details to **To Be Announced**. A null fee or seat count disables payment; there is no free/demo payment bypass. Set the real event facts, credentials and inventory before accepting registrations.

Brand palette, font tokens, logo, photography and contact placeholders are centralized in `src/config/theme.config.ts`. Tailwind utilities consume CSS variables emitted from that file, so normal brand swaps do not require component edits.

## 1. Local setup

Requirements: Node.js 20.9+ and Postgres 16+ (local Docker or managed/Supabase).

```bash
npm install
cp .env.example .env
# Optional local Postgres:
docker compose up -d db
```

Edit `.env` with a local `DATABASE_URL` and the credentials you have. Then edit `src/config/event.config.ts`:

```ts
date: { iso: "2027-02-21T10:00:00+05:30", /* ... */ }
fee: { amountInPaise: 149900, currency: "INR", /* ... */ } // ₹1,499
seatCount: 40,
```

Also set venue, host and real contact details. Run the idempotent migration:

```bash
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`. The migration creates all tables/indexes and synchronizes inventory to `seatCount`. It refuses to reduce capacity below confirmed + active held seats. If config and database capacity differ, booking stops safely until migration is rerun.

### Configuration files

- `src/config/theme.config.ts` — logo, palette, font tokens, photo alt text/art direction, contact placeholders.
- `src/config/event.config.ts` — event ID/edition, date, venue, server-side fee, seat count, hold duration, host and occupation options.
- `.env` — secrets only; never commit it. `.env.example` documents every variable.

Age is calculated at the configured event date. While the date is TBA, validation uses the current date; set the final date before launch. Ten-digit phone numbers are normalized as Indian numbers for duplicate protection; adjust `normalizePhone` if launching internationally.

## 2. Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical HTTP(S) origin used for metadata, OG and sitemap; no trailing slash |
| `DATABASE_URL` | Postgres connection string |
| `DB_POOL_SIZE` | Optional serverless connection pool size, default 10 |
| `DB_SSL` | `true` to enable Postgres SSL |
| `DB_SSL_CA` | Optional CA certificate; escaped `\n` is supported |
| `DB_SSL_REJECT_UNAUTHORIZED` | Defaults to true; only set false if your provider explicitly requires it |
| `RAZORPAY_KEY_ID` | Razorpay key ID; returned to Checkout.js, safe to be public |
| `RAZORPAY_KEY_SECRET` | Server-only Checkout signature and API secret |
| `RAZORPAY_WEBHOOK_SECRET` | Server-only raw-body webhook secret |
| `GOOGLE_SERVICE_ACCOUNT` | Base64-encoded service-account JSON (recommended) or single-line JSON |
| `SHEET_ID` | Google Sheet ID from its URL |
| `GOOGLE_SHEET_TAB` | Tab name, default `Sheet1`; spaces/quotes are escaped |
| `RESEND_API_KEY` | Resend server API key |
| `EMAIL_FROM` | Verified sender, e.g. `UNFOLD <hello@yourdomain.com>` |
| `CRON_SECRET` | Bearer secret for both scheduled endpoints |
| `RATE_LIMIT_SALT` | Random salt used to hash IPs before rate-limit storage |
| `ALLOW_DB_TESTS` | Safety interlock for the destructive local concurrency script; keep false |

Generate random secrets with `openssl rand -hex 32`. Never prefix secrets with `NEXT_PUBLIC_`.

## 3. Razorpay test mode

1. In the Razorpay Dashboard, switch to **Test Mode** and copy the test key ID/secret into `.env`.
2. Set the final fee and seat count in `event.config.ts`, then run `npm run db:migrate`.
3. Start the app. For webhooks on a local machine, expose port 3000 with ngrok/Cloudflare Tunnel and use the resulting HTTPS origin as `NEXT_PUBLIC_SITE_URL`.
4. In Razorpay Webhooks, create an endpoint:

   ```text
   https://your-public-origin/api/webhooks/razorpay
   ```

   Set a webhook secret, put it in `RAZORPAY_WEBHOOK_SECRET`, and subscribe to **`payment.captured`**.
5. Register with a test participant. Checkout receives only the server-created order ID, amount, currency and public key ID.
6. Use the current test-card instructions in the Razorpay Dashboard. Razorpay commonly documents card `4111 1111 1111 1111` with a future expiry and test CVV/OTP; follow the dashboard if its test flow differs.
7. Confirm all of the following:
   - booking status is `confirmed` and has a Razorpay payment ID;
   - `held_seats` decreased and `confirmed_seats` increased exactly once;
   - the confirmation page shows the booking ID;
   - one Sheets row and one confirmation email are produced.

The verify route checks the Checkout HMAC (`order_id|payment_id`), fetches the payment server-side, matches order/amount/currency to the booking, and captures an `authorized` payment for the booking’s server-side amount. The signed `payment.captured` webhook is an independent confirmation path. Both paths call the same idempotent transaction.

## 4. Google Sheets setup

1. Create a Google Cloud project and enable **Google Sheets API**.
2. Create a service account and download its JSON key. Keep this file private.
3. Create a sheet and share it with the service account’s `client_email` as **Editor**.
4. Put this header row in the first row of the target tab:

   ```text
   Timestamp | Booking ID | Name | Email | Phone | Age | DOB | Guardian Name | Guardian Phone | Guardian Consent | Payment ID | Amount (INR) | Status
   ```

5. Set `SHEET_ID` and `GOOGLE_SHEET_TAB`. Encode the JSON for safe env storage:

   ```bash
   base64 -w0 service-account.json
   # macOS: base64 -i service-account.json | tr -d '\n'
   ```

   Paste the output as `GOOGLE_SERVICE_ACCOUNT`. Single-line JSON also works.

Rows are appended **after confirmed payment only**. Sync runs asynchronously with three retries and persistent cron retry state. Before appending, the integration reads booking IDs in column B to avoid duplicates after an uncertain timeout. A Sheets outage never blocks or rolls back confirmation.

## 5. Confirmation email

Create a Resend account, verify a sender domain/address, and set `RESEND_API_KEY` + `EMAIL_FROM`. Email is sent after confirmation with the booking ID, event summary, amount actually paid and next steps. Delivery retries are asynchronous and persistent; the confirmation UI reports delayed delivery honestly rather than claiming an email was sent.

Resend was added as the email provider because the requested stack did not specify one.

## 6. Inventory and payment safety model

- `event_inventory` stores `total_seats`, `confirmed_seats` and `held_seats`, with a database capacity constraint.
- Every hold/confirmation/expiry operation locks the event inventory row first. Active holds count toward availability.
- A hold lasts 10 minutes. Expiry is handled lazily during availability/booking/confirmation and by cron.
- Confirmation atomically moves one seat from held to confirmed. Repeated callbacks/webhooks are idempotent.
- Partial unique indexes block duplicate active registrations by normalized email or phone.
- If a captured payment arrives after its hold expired and no seat can safely be allocated, the booking enters **`payment_review`**. The verified payment ID is retained for support/refund reconciliation; the site never oversells or silently drops the payment. Monitor this status and issue any required refund manually.
- Amount, currency, seat count and payment status are never trusted from the browser.

## 7. Scheduled jobs and deployment

`vercel.json` defines:

- `*/5 * * * *` → `/api/cron/release-holds` (also cleans old rate-limit/webhook records)
- `*/10 * * * *` → `/api/cron/sync-confirmations` (retries Sheets/email)

Set `CRON_SECRET`. Vercel sends it as a bearer token for cron calls. On another platform, call both HTTPS endpoints on the same schedules with:

```text
Authorization: Bearer YOUR_CRON_SECRET
```

Deployment checklist:

1. Use managed Postgres with encryption, restricted network access and backups. Protect backups—they contain PII.
2. Set every production env var and a canonical `NEXT_PUBLIC_SITE_URL=https://...`.
3. Run `npm run db:migrate` against production before enabling registration.
4. Deploy behind a trusted HTTPS proxy, then configure the public Razorpay webhook.
5. Ensure the Node host supports Next.js `after()` for post-response tasks. Cron provides persistent backup retries on every platform.
6. Monitor `payment_review`, failed Sheets/email states, webhook errors and database capacity. Do not log request bodies or participant PII.
7. Update the CSP `frame-ancestors` allowlist in `next.config.ts` for your actual preview/embed domains. It currently permits self, Arena and E2B previews so the Arena live preview works.

## 8. Tests and quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

See **`TEST_CHECKLIST.md`** for under-18, sold-out, concurrent last-seat, failed payment, webhook replay, Sheets failure, accessibility and responsive tests.

The real concurrency test requires a disposable loopback Postgres and is deliberately interlocked:

```bash
ALLOW_DB_TESTS=true \
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/unfold \
npm run db:test-concurrency
```

For Lighthouse, build and start locally, then audit the landing and registration pages on mobile and desktop. Images use `next/image` with AVIF/WebP, fonts are self-hosted, motion is reduced on request, and legal/confirmation routes have appropriate robots metadata.

## Project map

```text
src/app/                    Landing, legal, registration, confirmation and API routes
src/components/landing/     Two-section event landing page + header
src/components/registration/ Mobile form, availability and confirmation UI
src/config/                 Theme tokens and event facts
src/db/                     Postgres client, schema and atomic booking transactions
src/lib/payments/           Razorpay API and signature verification
src/lib/integrations/       Sheets and Resend retrying integrations
src/lib/security/           CSRF, rate limiting, cron auth and body limits
src/lib/validation/         Shared client/server registration rules
scripts/                    Migration and local concurrency test
```

## Still needed from you

See **`REQUIRED_INPUTS.md`** for the short supply list: final logo/photos, host details, date/venue/fee/seats, Razorpay and Google credentials, Postgres, Resend sender, real contact links and operations ownership.
