CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS event_inventory (
  event_id text PRIMARY KEY,
  total_seats integer NOT NULL CHECK (total_seats >= 0),
  confirmed_seats integer NOT NULL DEFAULT 0 CHECK (confirmed_seats >= 0),
  held_seats integer NOT NULL DEFAULT 0 CHECK (held_seats >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_capacity CHECK (confirmed_seats + held_seats <= total_seats)
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference text NOT NULL UNIQUE,
  event_id text NOT NULL REFERENCES event_inventory(event_id),
  full_name text NOT NULL,
  email text NOT NULL,
  email_normalized text NOT NULL,
  phone text NOT NULL,
  phone_normalized text NOT NULL,
  dob date NOT NULL,
  age integer NOT NULL CHECK (age BETWEEN 16 AND 35),
  occupation text NOT NULL,
  guardian_name text,
  guardian_phone text,
  guardian_phone_normalized text,
  guardian_consent boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'hold' CHECK (status IN (
    'hold', 'pending', 'confirmed', 'expired', 'payment_failed', 'payment_review', 'cancelled'
  )),
  amount_in_paise integer NOT NULL CHECK (amount_in_paise > 0),
  currency char(3) NOT NULL,
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text UNIQUE,
  hold_expires_at timestamptz NOT NULL,
  confirmation_token_hash text NOT NULL,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  sheet_sync_status text NOT NULL DEFAULT 'pending' CHECK (sheet_sync_status IN ('pending', 'syncing', 'synced', 'failed')),
  sheet_sync_attempts integer NOT NULL DEFAULT 0,
  sheet_synced_at timestamptz,
  email_status text NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending', 'sending', 'sent', 'failed', 'skipped')),
  email_attempts integer NOT NULL DEFAULT 0,
  email_sent_at timestamptz,
  CONSTRAINT guardian_details CHECK (
    (age < 18 AND guardian_name IS NOT NULL AND guardian_phone IS NOT NULL AND guardian_consent = true)
    OR
    (age >= 18 AND guardian_name IS NULL AND guardian_phone IS NULL AND guardian_consent = false)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_email_unique
  ON bookings (event_id, email_normalized)
  WHERE status IN ('hold', 'pending', 'confirmed', 'payment_review');

CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_phone_unique
  ON bookings (event_id, phone_normalized)
  WHERE status IN ('hold', 'pending', 'confirmed', 'payment_review');

CREATE INDEX IF NOT EXISTS bookings_hold_expiry_idx
  ON bookings (event_id, hold_expires_at)
  WHERE status IN ('hold', 'pending');

CREATE INDEX IF NOT EXISTS bookings_order_idx ON bookings (razorpay_order_id);
CREATE INDEX IF NOT EXISTS bookings_confirmation_idx ON bookings (id, status);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key text NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 1,
  PRIMARY KEY (bucket_key, window_start)
);

CREATE TABLE IF NOT EXISTS processed_webhooks (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookings_sheet_retry_idx
  ON bookings (sheet_sync_status, updated_at)
  WHERE status = 'confirmed' AND sheet_sync_status <> 'synced';

CREATE INDEX IF NOT EXISTS bookings_email_retry_idx
  ON bookings (email_status, updated_at)
  WHERE status = 'confirmed' AND email_status NOT IN ('sent', 'skipped');
