import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";
import { eventConfig } from "@/config/event.config";
import { getPool, query, withTransaction } from "@/db/client";
import {
  AppError,
  ConfigError,
  DuplicateRegistrationError,
  PaymentError,
  SoldOutError,
} from "@/lib/server/errors";
import { normalizePhone } from "@/lib/validation/registration";
import type { RegistrationPayload } from "@/lib/validation/registration";

const ACTIVE_STATUSES = ["hold", "pending", "confirmed", "payment_review"];
const HOLD_STATUSES = ["hold", "pending"];

const BOOKING_COLUMNS = `
  id, booking_reference, event_id, full_name, email, email_normalized,
  phone, phone_normalized, dob::text AS dob, age, occupation,
  guardian_name, guardian_phone, guardian_phone_normalized, guardian_consent,
  status, amount_in_paise, currency::text AS currency,
  razorpay_order_id, razorpay_payment_id, hold_expires_at,
  confirmation_token_hash, confirmed_at, created_at, updated_at,
  sheet_sync_status, sheet_sync_attempts, sheet_synced_at,
  email_status, email_attempts, email_sent_at
`;

export type BookingStatus =
  | "hold"
  | "pending"
  | "confirmed"
  | "expired"
  | "payment_failed"
  | "payment_review"
  | "cancelled";

export interface BookingRow {
  id: string;
  booking_reference: string;
  event_id: string;
  full_name: string;
  email: string;
  email_normalized: string;
  phone: string;
  phone_normalized: string;
  dob: string;
  age: number;
  occupation: string;
  guardian_name: string | null;
  guardian_phone: string | null;
  guardian_phone_normalized: string | null;
  guardian_consent: boolean;
  status: BookingStatus;
  amount_in_paise: number;
  currency: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  hold_expires_at: Date;
  confirmation_token_hash: string;
  confirmed_at: Date | null;
  created_at: Date;
  updated_at: Date;
  sheet_sync_status: "pending" | "syncing" | "synced" | "failed";
  sheet_sync_attempts: number;
  sheet_synced_at: Date | null;
  email_status: "pending" | "sending" | "sent" | "failed" | "skipped";
  email_attempts: number;
  email_sent_at: Date | null;
}

interface InventoryRow {
  event_id: string;
  total_seats: number;
  confirmed_seats: number;
  held_seats: number;
}

export interface Availability {
  status: "available" | "low" | "sold_out" | "unconfigured";
  availableSeats: number | null;
  totalSeats: number | null;
  confirmedSeats: number | null;
  activeHolds: number | null;
  holdMinutes: number;
}

export interface CreateHoldResult {
  booking: BookingRow;
  confirmationToken: string;
}

export interface ConfirmPaymentInput {
  bookingId?: string;
  orderId: string;
  paymentId: string;
  amountInPaise: number;
  currency: string;
}

export interface ConfirmPaymentResult {
  booking: BookingRow;
  confirmed: boolean;
  alreadyConfirmed: boolean;
  needsReview: boolean;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function assertPurchasable(): { amountInPaise: number; seatCount: number } {
  if (eventConfig.fee.amountInPaise === null || eventConfig.fee.amountInPaise <= 0) {
    throw new ConfigError("Ticket pricing is not configured yet. Please check back soon.");
  }
  if (eventConfig.seatCount === null || eventConfig.seatCount < 1) {
    throw new ConfigError("Seat inventory is not configured yet. Please check back soon.");
  }
  return { amountInPaise: eventConfig.fee.amountInPaise, seatCount: eventConfig.seatCount };
}

async function lockInventory(
  client: PoolClient,
  eventId: string,
  expectedSeats?: number,
): Promise<InventoryRow> {
  if (expectedSeats !== undefined) {
    await client.query(
      `INSERT INTO event_inventory (event_id, total_seats)
       VALUES ($1, $2)
       ON CONFLICT (event_id) DO NOTHING`,
      [eventId, expectedSeats],
    );
  }
  const result = await client.query<InventoryRow>(
    `SELECT event_id, total_seats, confirmed_seats, held_seats
     FROM event_inventory WHERE event_id = $1 FOR UPDATE`,
    [eventId],
  );
  const inventory = result.rows[0];
  if (!inventory) throw new ConfigError("Event inventory is not configured.");
  if (expectedSeats !== undefined && inventory.total_seats !== expectedSeats) {
    throw new ConfigError("Seat inventory is out of sync with the event configuration. Run the database migration.");
  }
  return inventory;
}

/** Caller must hold the event_inventory row lock. */
async function releaseExpiredHoldsLocked(client: PoolClient, eventId: string): Promise<number> {
  const expired = await client.query<{ count: number }>(
    `WITH expired AS (
       UPDATE bookings
       SET status = 'expired', updated_at = now()
       WHERE event_id = $1
         AND status IN ('hold', 'pending')
         AND hold_expires_at <= now()
       RETURNING id
     )
     SELECT count(*)::int AS count FROM expired`,
    [eventId],
  );
  const count = expired.rows[0]?.count ?? 0;
  if (count > 0) {
    await client.query(
      `UPDATE event_inventory
       SET held_seats = held_seats - $2, updated_at = now()
       WHERE event_id = $1`,
      [eventId, count],
    );
  }
  return count;
}

export async function getAvailability(): Promise<Availability> {
  if (eventConfig.seatCount === null) {
    return {
      status: "unconfigured",
      availableSeats: null,
      totalSeats: null,
      confirmedSeats: null,
      activeHolds: null,
      holdMinutes: eventConfig.seatHoldMinutes,
    };
  }

  return withTransaction(async (client) => {
    const inventory = await lockInventory(client, eventConfig.id, eventConfig.seatCount ?? undefined);
    await releaseExpiredHoldsLocked(client, eventConfig.id);
    const current = await client.query<InventoryRow>(
      `SELECT event_id, total_seats, confirmed_seats, held_seats
       FROM event_inventory WHERE event_id = $1`,
      [eventConfig.id],
    );
    const value = current.rows[0] ?? inventory;
    const availableSeats = Math.max(0, value.total_seats - value.confirmed_seats - value.held_seats);
    const lowThreshold = Math.max(3, Math.ceil(value.total_seats * 0.1));
    return {
      status: availableSeats === 0 ? "sold_out" : availableSeats <= lowThreshold ? "low" : "available",
      availableSeats,
      totalSeats: value.total_seats,
      confirmedSeats: value.confirmed_seats,
      activeHolds: value.held_seats,
      holdMinutes: eventConfig.seatHoldMinutes,
    } satisfies Availability;
  });
}

export async function createBookingHold(
  data: RegistrationPayload,
  age: number,
): Promise<CreateHoldResult> {
  const { amountInPaise, seatCount } = assertPurchasable();
  const confirmationToken = randomBytes(32).toString("base64url");
  const confirmationTokenHash = hashToken(confirmationToken);
  const bookingReference = `UNF-${randomBytes(6).toString("hex").toUpperCase()}`;
  const isMinor = age < 18;
  const emailNormalized = data.email.toLowerCase();
  const phoneNormalized = normalizePhone(data.phone);
  const guardianPhoneNormalized = isMinor && data.guardianPhone ? normalizePhone(data.guardianPhone) : null;

  const booking = await withTransaction(async (client) => {
    let inventory = await lockInventory(client, eventConfig.id, seatCount);
    await releaseExpiredHoldsLocked(client, eventConfig.id);
    inventory = await lockInventory(client, eventConfig.id);

    const duplicate = await client.query(
      `SELECT 1 FROM bookings
       WHERE event_id = $1 AND status = ANY($2::text[])
         AND (email_normalized = $3 OR phone_normalized = $4)
       LIMIT 1`,
      [eventConfig.id, ACTIVE_STATUSES, emailNormalized, phoneNormalized],
    );
    if (duplicate.rowCount) throw new DuplicateRegistrationError();

    if (inventory.confirmed_seats + inventory.held_seats >= inventory.total_seats) {
      throw new SoldOutError();
    }

    const reserved = await client.query(
      `UPDATE event_inventory
       SET held_seats = held_seats + 1, updated_at = now()
       WHERE event_id = $1 AND confirmed_seats + held_seats < total_seats
       RETURNING event_id`,
      [eventConfig.id],
    );
    if (!reserved.rowCount) throw new SoldOutError();

    const inserted = await client.query<BookingRow>(
      `INSERT INTO bookings (
         booking_reference, event_id, full_name, email, email_normalized,
         phone, phone_normalized, dob, age, occupation,
         guardian_name, guardian_phone, guardian_phone_normalized, guardian_consent,
         status, amount_in_paise, currency, hold_expires_at, confirmation_token_hash
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
         $11, $12, $13, $14, 'hold', $15, $16,
         now() + ($17::int * interval '1 minute'), $18
       )
       RETURNING ${BOOKING_COLUMNS}`,
      [
        bookingReference,
        eventConfig.id,
        data.fullName,
        data.email,
        emailNormalized,
        data.phone,
        phoneNormalized,
        data.dob,
        age,
        data.occupation,
        isMinor ? data.guardianName : null,
        isMinor ? data.guardianPhone : null,
        guardianPhoneNormalized,
        isMinor,
        amountInPaise,
        eventConfig.fee.currency,
        eventConfig.seatHoldMinutes,
        confirmationTokenHash,
      ],
    );

    const row = inserted.rows[0];
    if (!row) throw new AppError("Could not create the reservation.", 500);
    return row;
  });

  return { booking, confirmationToken };
}

export async function attachRazorpayOrder(bookingId: string, orderId: string): Promise<BookingRow> {
  return withTransaction(async (client) => {
    const lookup = await client.query<{ event_id: string }>(
      "SELECT event_id FROM bookings WHERE id = $1",
      [bookingId],
    );
    if (!lookup.rows[0]) throw new PaymentError("Reservation not found.", 404);
    await lockInventory(client, lookup.rows[0].event_id);
    const result = await client.query<BookingRow>(
      `UPDATE bookings
       SET status = 'pending', razorpay_order_id = $2, updated_at = now()
       WHERE id = $1 AND status = 'hold' AND razorpay_order_id IS NULL
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId, orderId],
    );
    if (!result.rows[0]) {
      throw new PaymentError("This reservation changed. Please start again before paying.", 409);
    }
    return result.rows[0];
  });
}

/** Used only when order creation fails before Checkout opens. */
export async function releaseUnpaidHold(bookingId: string): Promise<void> {
  const lookup = await query<{ event_id: string }>("SELECT event_id FROM bookings WHERE id = $1", [bookingId]);
  const eventId = lookup.rows[0]?.event_id;
  if (!eventId) return;

  await withTransaction(async (client) => {
    await lockInventory(client, eventId);
    const released = await client.query(
      `UPDATE bookings
       SET status = 'payment_failed', updated_at = now()
       WHERE id = $1 AND status IN ('hold', 'pending') AND razorpay_order_id IS NULL
       RETURNING id`,
      [bookingId],
    );
    if (released.rowCount) {
      await client.query(
        `UPDATE event_inventory
         SET held_seats = GREATEST(0, held_seats - 1), updated_at = now()
         WHERE event_id = $1`,
        [eventId],
      );
    }
  });
}

export async function releaseAllExpiredHolds(): Promise<number> {
  const events = await query<{ event_id: string }>("SELECT event_id FROM event_inventory ORDER BY event_id");
  let released = 0;
  for (const event of events.rows) {
    released += await withTransaction(async (client) => {
      await lockInventory(client, event.event_id);
      return releaseExpiredHoldsLocked(client, event.event_id);
    });
  }
  return released;
}

export async function confirmVerifiedPayment(input: ConfirmPaymentInput): Promise<ConfirmPaymentResult> {
  return withTransaction(async (client) => {
    const lookup = await client.query<{ id: string; event_id: string }>(
      `SELECT id, event_id FROM bookings
       WHERE razorpay_order_id = $1 ${input.bookingId ? "AND id = $2" : ""}
       LIMIT 1`,
      input.bookingId ? [input.orderId, input.bookingId] : [input.orderId],
    );
    const found = lookup.rows[0];
    if (!found) throw new PaymentError("We couldn’t match that payment to a reservation.", 404);

    await lockInventory(client, found.event_id);
    await releaseExpiredHoldsLocked(client, found.event_id);

    const bookingResult = await client.query<BookingRow>(
      `SELECT ${BOOKING_COLUMNS} FROM bookings WHERE id = $1 FOR UPDATE`,
      [found.id],
    );
    const booking = bookingResult.rows[0];
    if (!booking) throw new PaymentError("Reservation not found.", 404);

    if (
      booking.razorpay_order_id !== input.orderId ||
      booking.amount_in_paise !== input.amountInPaise ||
      booking.currency !== input.currency
    ) {
      throw new PaymentError("Payment details do not match the reservation. Contact support before paying again.", 409);
    }

    if (booking.status === "confirmed") {
      if (booking.razorpay_payment_id !== input.paymentId) {
        throw new PaymentError("A different payment is already attached to this booking. Contact support.", 409);
      }
      return { booking, confirmed: false, alreadyConfirmed: true, needsReview: false };
    }

    const inventoryResult = await client.query<InventoryRow>(
      `SELECT event_id, total_seats, confirmed_seats, held_seats
       FROM event_inventory WHERE event_id = $1`,
      [found.event_id],
    );
    const inventory = inventoryResult.rows[0];
    if (!inventory) throw new ConfigError("Event inventory is not configured.");

    const hasActiveHold = HOLD_STATUSES.includes(booking.status);
    if (hasActiveHold) {
      const moved = await client.query(
        `UPDATE event_inventory
         SET held_seats = held_seats - 1, confirmed_seats = confirmed_seats + 1, updated_at = now()
         WHERE event_id = $1 AND held_seats > 0 AND confirmed_seats < total_seats
         RETURNING event_id`,
        [found.event_id],
      );
      if (!moved.rowCount) throw new AppError("Inventory could not be updated safely.", 409, "inventory_conflict");
    } else if (inventory.confirmed_seats + inventory.held_seats >= inventory.total_seats) {
      // A late captured payment must never oversell the event. Keep the verified
      // payment ID for support/refund reconciliation instead of losing it.
      const review = await client.query<BookingRow>(
        `UPDATE bookings
         SET status = 'payment_review', razorpay_payment_id = $2, updated_at = now()
         WHERE id = $1
         RETURNING ${BOOKING_COLUMNS}`,
        [booking.id, input.paymentId],
      );
      return {
        booking: review.rows[0] ?? booking,
        confirmed: false,
        alreadyConfirmed: false,
        needsReview: true,
      };
    } else {
      await client.query(
        `UPDATE event_inventory
         SET confirmed_seats = confirmed_seats + 1, updated_at = now()
         WHERE event_id = $1 AND confirmed_seats + held_seats < total_seats`,
        [found.event_id],
      );
    }

    const confirmed = await client.query<BookingRow>(
      `UPDATE bookings
       SET status = 'confirmed',
           razorpay_payment_id = $2,
           confirmed_at = COALESCE(confirmed_at, now()),
           sheet_sync_status = CASE WHEN sheet_sync_status = 'synced' THEN sheet_sync_status ELSE 'pending' END,
           email_status = CASE WHEN email_status IN ('sent', 'skipped') THEN email_status ELSE 'pending' END,
           updated_at = now()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [booking.id, input.paymentId],
    );

    return {
      booking: confirmed.rows[0] ?? booking,
      confirmed: true,
      alreadyConfirmed: false,
      needsReview: false,
    };
  });
}

export async function getBookingById(bookingId: string): Promise<BookingRow | null> {
  const result = await query<BookingRow>(`SELECT ${BOOKING_COLUMNS} FROM bookings WHERE id = $1`, [bookingId]);
  return result.rows[0] ?? null;
}

export async function getBookingByOrderId(orderId: string): Promise<BookingRow | null> {
  const result = await query<BookingRow>(
    `SELECT ${BOOKING_COLUMNS} FROM bookings WHERE razorpay_order_id = $1`,
    [orderId],
  );
  return result.rows[0] ?? null;
}

export function isValidConfirmationToken(booking: BookingRow, token: string): boolean {
  const expected = Buffer.from(booking.confirmation_token_hash, "hex");
  const received = Buffer.from(hashToken(token), "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function getConfirmedBookingWithToken(
  bookingId: string,
  token: string,
): Promise<BookingRow> {
  const booking = await getBookingById(bookingId);
  if (!booking || !isValidConfirmationToken(booking, token)) {
    throw new AppError("Confirmation link is invalid. Contact us with your booking reference.", 404, "invalid_confirmation");
  }
  return booking;
}

export async function getConfirmationRetryIds(): Promise<string[]> {
  const result = await query<{ id: string }>(
    `SELECT id FROM bookings
     WHERE status = 'confirmed' AND (
       sheet_sync_status IN ('pending', 'failed')
       OR (sheet_sync_status = 'syncing' AND updated_at < now() - interval '15 minutes')
       OR email_status IN ('pending', 'failed')
       OR (email_status = 'sending' AND updated_at < now() - interval '15 minutes')
     )
     ORDER BY created_at ASC
     LIMIT 50`,
  );
  return result.rows.map((row) => row.id);
}

export async function markWebhookProcessed(eventId: string, eventType: string): Promise<boolean> {
  const result = await getPool().query(
    `INSERT INTO processed_webhooks (event_id, event_type)
     VALUES ($1, $2)
     ON CONFLICT (event_id) DO NOTHING
     RETURNING event_id`,
    [eventId, eventType],
  );
  return Boolean(result.rowCount);
}

export async function hasProcessedWebhook(eventId: string): Promise<boolean> {
  const result = await query("SELECT 1 FROM processed_webhooks WHERE event_id = $1", [eventId]);
  return Boolean(result.rowCount);
}
