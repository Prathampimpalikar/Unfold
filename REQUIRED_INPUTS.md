# UNFOLD — inputs still needed

1. **Final brand assets:** logo files (SVG preferred), real campaign photography, and approval of the placeholder palette/type direction. Current photos and host portrait are AI-generated placeholders.
2. **Host details:** name, role, short bio, real portrait and social/contact links.
3. **Final event facts:** date/time + timezone, venue name/address/map URL, fee in paise, and total seat count. Add these in `src/config/event.config.ts`; TBA values intentionally disable payment.
4. **Razorpay:** key ID, key secret, and a webhook secret for `payment.captured` at `/api/webhooks/razorpay`.
5. **Postgres:** production `DATABASE_URL` (Supabase or another managed Postgres) and SSL CA/settings if required.
6. **Google:** service-account JSON, Sheets API enabled, `SHEET_ID`, tab name, and Editor access granted to the service-account email.
7. **Email:** Resend API key and a verified `EMAIL_FROM` address for confirmation emails.
8. **Operations:** real support/Instagram/contact addresses, `CRON_SECRET`, `RATE_LIMIT_SALT`, canonical HTTPS domain, and a person responsible for monitoring `payment_review` rows/refunds.
