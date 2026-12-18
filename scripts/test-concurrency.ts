import "dotenv/config";
import { randomUUID } from "node:crypto";
import { eventConfig } from "../src/config/event.config";
import {
  attachRazorpayOrder,
  confirmVerifiedPayment,
  createBookingHold,
  getAvailability,
  releaseAllExpiredHolds,
} from "../src/db/bookings";
import { getPool, query } from "../src/db/client";
import type { RegistrationPayload } from "../src/lib/validation/registration";

/**
 * Destructive, local-only integration test. It deletes only the configured
 * event's rows. ALLOW_DB_TESTS=true and a loopback DATABASE_URL are mandatory.
 */
async function run() {
  if (process.env.ALLOW_DB_TESTS !== "true") throw new Error("Set ALLOW_DB_TESTS=true for this destructive test.");
  const databaseUrl = process.env.DATABASE_URL ?? "";
  if (!/^postgres(ql)?:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(databaseUrl)) {
    throw new Error("Refusing to run against a non-loopback DATABASE_URL.");
  }

  const schema = await import("node:fs/promises").then(({ readFile }) =>
    readFile(new URL("../src/db/schema.sql", import.meta.url), "utf8"),
  );
  await getPool().query(schema);
  const mutable = eventConfig as unknown as {
    seatCount: number | null;
    fee: { amountInPaise: number | null };
  };
  const originalSeats = mutable.seatCount;
  const originalFee = mutable.fee.amountInPaise;
  mutable.seatCount = 1;
  mutable.fee.amountInPaise = 100_000;

  const participant = (index: number): RegistrationPayload => ({
    fullName: `Test Participant ${index}`,
    email: `unfold-test-${index}-${randomUUID()}@example.com`,
    phone: `+1555000${String(index).padStart(4, "0")}`,
    dob: "1998-01-01",
    occupation: "designer",
    guardianName: undefined,
    guardianPhone: undefined,
    guardianConsent: false,
  });

  const cleanup = async () => {
    await query("DELETE FROM bookings WHERE event_id = $1", [eventConfig.id]);
    await query("DELETE FROM event_inventory WHERE event_id = $1", [eventConfig.id]);
  };

  try {
    await cleanup();
    const attempts = await Promise.allSettled(
      Array.from({ length: 8 }, (_, index) => createBookingHold(participant(index), 28)),
    );
    const winners = attempts.filter((result) => result.status === "fulfilled");
    const losers = attempts.filter((result) => result.status === "rejected");
    if (winners.length !== 1 || losers.length !== 7) {
      throw new Error(`Last-seat race failed: ${winners.length} winners, ${losers.length} losers.`);
    }
    const availability = await getAvailability();
    if (availability.status !== "sold_out" || availability.activeHolds !== 1) {
      throw new Error("Inventory does not reflect exactly one active hold.");
    }
    console.log("PASS: 8 concurrent requests produced exactly 1 hold and 7 sold-out rejections.");

    const winningAttempt = winners[0];
    if (winningAttempt.status !== "fulfilled") throw new Error("Missing winning hold.");
    const { booking } = winningAttempt.value;
    const orderId = `order_test_${randomUUID().replace(/-/g, "")}`;
    const paymentId = `pay_test_${randomUUID().replace(/-/g, "")}`;
    await attachRazorpayOrder(booking.id, orderId);

    const confirmations = await Promise.all(
      Array.from({ length: 6 }, () =>
        confirmVerifiedPayment({
          bookingId: booking.id,
          orderId,
          paymentId,
          amountInPaise: 100_000,
          currency: "INR",
        }),
      ),
    );
    if (confirmations.filter((result) => result.confirmed).length !== 1) {
      throw new Error("Payment confirmation was not idempotent.");
    }
    if (!confirmations.every((result) => result.booking.status === "confirmed")) {
      throw new Error("A concurrent confirmation returned a non-confirmed booking.");
    }
    const confirmedAvailability = await getAvailability();
    if (confirmedAvailability.confirmedSeats !== 1 || confirmedAvailability.activeHolds !== 0) {
      throw new Error("Atomic hold-to-confirmed inventory transfer failed.");
    }
    console.log("PASS: 6 concurrent confirmations confirmed once; inventory moved atomically from held to confirmed.");

    await cleanup();
    mutable.seatCount = 2;
    const expiring = await createBookingHold(participant(90), 28);
    await query("UPDATE bookings SET hold_expires_at = now() - interval '1 second' WHERE id = $1", [expiring.booking.id]);
    const released = await releaseAllExpiredHolds();
    if (released < 1) throw new Error("Expired hold was not released.");
    const afterExpiry = await getAvailability();
    if (afterExpiry.activeHolds !== 0 || afterExpiry.availableSeats !== 2) {
      throw new Error("Expired hold inventory was not restored.");
    }
    console.log("PASS: expired hold released and seat inventory restored.");
  } finally {
    await cleanup().catch(() => undefined);
    mutable.seatCount = originalSeats;
    mutable.fee.amountInPaise = originalFee;
    await getPool().end();
  }
}

run().catch((error: unknown) => {
  console.error("Integration test failed:", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
});
