# UNFOLD test checklist

Use Razorpay **test mode** and a disposable Postgres database. Never run destructive integration tests against production. Record booking IDs rather than participant PII in test notes.

## Automated checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

For the real row-lock/race test, start disposable Postgres, apply `src/db/schema.sql`, then:

```bash
ALLOW_DB_TESTS=true \
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/unfold \
npm run db:test-concurrency
```

The script is loopback-only, deletes only the configured event’s test rows, fires 8 requests at one seat, repeats confirmation 6 times, and tests expired-hold release.

## Registration and age rules

- [ ] **Adult (18–35):** valid details create a hold and Razorpay order; no guardian fields appear.
- [ ] **Exactly 16 and exactly 35:** accepted on the birthday boundary; one day outside is blocked.
- [ ] **Under 18:** changing DOB reveals guardian name, guardian phone and consent. Each is mandatory on client and server. Missing any one returns a field error and creates no order.
- [ ] **Under 16 / over 35 / future DOB:** friendly block appears; no hold, order or payment is created.
- [ ] **Server tampering:** change age, amount, currency, seat count or status in the browser request. Server ignores/rejects it; amount always comes from `event.config.ts` and the booking row.
- [ ] **Duplicate registration:** the same normalized email or phone cannot create a second active hold/confirmed booking. Expired/failed holds do not block a fresh attempt.

## Inventory and concurrency

- [ ] **Live availability:** available/low counts update on load, focus and the 30-second poll; responses are `no-store`.
- [ ] **Sold out:** zero available seats disables payment and shows the waitlist/notify email action. Direct API submission also returns `sold_out`.
- [ ] **Concurrent last seat:** run the automated script or send simultaneous requests with distinct users. Exactly one hold succeeds; inventory never exceeds `total_seats`.
- [ ] **Hold expiry:** wait 10 minutes or expire a test row in SQL. Lazy cleanup/cron releases it and restores availability.
- [ ] **Late captured payment:** capture after hold expiry while another hold occupies the last seat. Booking enters `payment_review`; no oversell, Sheets row or confirmation email occurs. Support must reconcile/refund.

## Razorpay payment states

- [ ] **Successful payment:** Checkout opens with the server-created order. Signature is verified, authorized payment is captured server-side if needed, and only then does status become `confirmed`.
- [ ] **Failed payment:** use Razorpay’s current test failure method. Form data remains intact; retry uses the same order while the hold is valid.
- [ ] **Cancel/dismiss:** no confirmation occurs; form data and hold remain. Retry Payment reopens Checkout.
- [ ] **Verification network failure:** stop the app immediately after payment, then restart. Retry Verification is shown instead of Pay Again. A repeated callback/webhook confirms only once.
- [ ] **Webhook-only confirmation:** complete payment while blocking the browser verify request. The signed `payment.captured` webhook confirms the booking.
- [ ] **Webhook replay:** send the identical raw body and signature twice. The second response is idempotent/duplicate; seat count, payment ID, Sheets row and email are not duplicated.
- [ ] **Invalid signatures:** alter the Checkout signature or webhook raw body. Both are rejected before inventory changes.
- [ ] **Amount mismatch:** alter a test payment/order amount. Confirmation is rejected and flagged for support; client-supplied amounts are never used.

## Google Sheets and email

- [ ] **Successful sync:** exactly one row appears after confirmation with timestamp, booking ID, participant/guardian details, payment ID, amount and Confirmed status.
- [ ] **Sheets failure:** revoke service-account access or use an invalid tab temporarily. Payment confirmation still succeeds. Three retries run asynchronously; the 10-minute cron retries persistent failures. Restore access and verify the booking ID is not duplicated.
- [ ] **Uncertain append result:** simulate a timeout after Google appends. The next retry reads column B and skips an existing booking ID.
- [ ] **Email failure:** use an invalid Resend key temporarily. Confirmation remains valid, UI honestly reports delayed email, and cron retries after restoring the key.
- [ ] **Pre-confirmation sync:** inspect pending/failed/expired bookings. None may appear in Sheets or trigger confirmation email.

## Security, accessibility and responsive UX

- [ ] Cross-origin JSON POSTs, invalid content types, oversized bodies and rate-limit bursts are rejected.
- [ ] Cron endpoints reject missing/incorrect bearer tokens; webhooks rely on Razorpay’s raw-body signature.
- [ ] Production HTTP redirects to HTTPS; HSTS and security headers are present. No secret uses a `NEXT_PUBLIC_` variable.
- [ ] Complete registration using keyboard only; errors are announced and focus moves to the first invalid field.
- [ ] Test 320px, 390px, tablet and desktop widths; tap targets are at least 44px and the mobile sticky CTA does not cover the footer.
- [ ] Enable `prefers-reduced-motion`; parallax, reveals and the pinned horizontal timeline become static.
- [ ] Run Lighthouse mobile + desktop for performance, accessibility, best practices and SEO; inspect AVIF/WebP image delivery and self-hosted fonts.
- [ ] Open Graph/Twitter cards, canonical URLs, sitemap, robots and legal pages resolve on the canonical HTTPS domain.
