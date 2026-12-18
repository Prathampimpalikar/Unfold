import {
  attachRazorpayOrder,
  createBookingHold,
  releaseUnpaidHold,
} from "@/db/bookings";
import { createRazorpayOrder } from "@/lib/payments/razorpay";
import { assertSameOrigin, errorResponse, noStoreJson, readJsonBody } from "@/lib/security/http";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { AppError, ConfigError, PaymentError } from "@/lib/server/errors";
import {
  calculateAge,
  getAgeReferenceDate,
  validateRegistration,
} from "@/lib/validation/registration";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let bookingId: string | undefined;
  let orderAttached = false;
  try {
    assertSameOrigin(request);
    await consumeRateLimit(request, "registration", 8, 60);
    const body = await readJsonBody(request);
    const referenceDate = getAgeReferenceDate();
    const parsed = validateRegistration(body, referenceDate);
    if (!parsed.success) {
      const fields: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        fields[field] = [...(fields[field] ?? []), issue.message];
      }
      throw new AppError("Please check the highlighted fields.", 400, "validation_error", fields);
    }

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new ConfigError("Payments are not configured yet. Please check back soon.");
    }

    const age = calculateAge(parsed.data.dob, referenceDate);
    const { booking, confirmationToken } = await createBookingHold(parsed.data, age);
    bookingId = booking.id;

    const order = await createRazorpayOrder({
      amountInPaise: booking.amount_in_paise,
      currency: booking.currency,
      receipt: booking.booking_reference,
      bookingId: booking.id,
    });
    if (order.amount !== booking.amount_in_paise || order.currency !== booking.currency) {
      throw new PaymentError("The payment order did not match the ticket price. Please try again.", 502);
    }

    const pendingBooking = await attachRazorpayOrder(booking.id, order.id);
    orderAttached = true;

    return noStoreJson(
      {
        bookingId: pendingBooking.id,
        bookingReference: pendingBooking.booking_reference,
        orderId: order.id,
        amount: pendingBooking.amount_in_paise,
        currency: pendingBooking.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        holdExpiresAt: pendingBooking.hold_expires_at,
        confirmationToken,
        participant: { fullName: pendingBooking.full_name, email: pendingBooking.email },
      },
      201,
    );
  } catch (error) {
    if (bookingId && !orderAttached) {
      await releaseUnpaidHold(bookingId).catch(() => undefined);
    }
    return errorResponse(error);
  }
}
