import { z } from "zod";
import {
  confirmVerifiedPayment,
  getBookingByOrderId,
} from "@/db/bookings";
import {
  captureRazorpayPayment,
  getRazorpayPayment,
  verifyCheckoutSignature,
} from "@/lib/payments/razorpay";
import { assertSameOrigin, errorResponse, noStoreJson, readJsonBody } from "@/lib/security/http";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { scheduleConfirmationTasks } from "@/lib/server/confirmation-tasks";
import { AppError, PaymentError } from "@/lib/server/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const verificationSchema = z
  .object({
    bookingId: z.uuid(),
    orderId: z.string().regex(/^[A-Za-z0-9_]+$/).max(100),
    paymentId: z.string().regex(/^[A-Za-z0-9_]+$/).max(100),
    signature: z.string().regex(/^[a-f0-9]{64}$/i),
  })
  .strict();

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await consumeRateLimit(request, "payment-verify", 20, 60);
    const payload = verificationSchema.parse(await readJsonBody(request));

    if (!verifyCheckoutSignature(payload)) {
      throw new AppError("Payment signature is invalid. Contact support before paying again.", 400, "invalid_signature");
    }

    const existing = await getBookingByOrderId(payload.orderId);
    if (!existing || existing.id !== payload.bookingId) {
      throw new PaymentError("We couldn’t match that payment to a reservation.", 404);
    }

    if (existing.status === "confirmed" && existing.razorpay_payment_id === payload.paymentId) {
      scheduleConfirmationTasks(existing.id);
      return noStoreJson({
        status: "confirmed",
        bookingId: existing.id,
        bookingReference: existing.booking_reference,
        alreadyConfirmed: true,
      });
    }

    let payment = await getRazorpayPayment(payload.paymentId);
    if (payment.id !== payload.paymentId || payment.order_id !== payload.orderId) {
      throw new PaymentError("Payment details do not match this reservation.", 409);
    }
    if (payment.amount !== existing.amount_in_paise || payment.currency !== existing.currency) {
      throw new PaymentError("Payment amount does not match the ticket price. Contact support.", 409);
    }

    if (payment.status === "failed") {
      return noStoreJson(
        { status: "failed", message: "Payment failed. Your details are safe; please retry when ready." },
        402,
      );
    }

    if (payment.status === "authorized") {
      payment = await captureRazorpayPayment({
        paymentId: payment.id,
        amountInPaise: existing.amount_in_paise,
        currency: existing.currency,
      });
    }

    if (payment.status !== "captured") {
      return noStoreJson(
        { status: "pending", message: "Payment is processing. Check again shortly before trying another payment." },
        202,
      );
    }

    const result = await confirmVerifiedPayment({
      bookingId: existing.id,
      orderId: payload.orderId,
      paymentId: payload.paymentId,
      amountInPaise: payment.amount,
      currency: payment.currency,
    });

    if (result.needsReview) {
      return noStoreJson(
        {
          status: "payment_review",
          message: "Payment was received, but the final seat had already been allocated. Our team will reconcile this and contact you about a refund. Please don’t pay again.",
        },
        409,
      );
    }

    scheduleConfirmationTasks(result.booking.id);
    return noStoreJson({
      status: "confirmed",
      bookingId: result.booking.id,
      bookingReference: result.booking.booking_reference,
      alreadyConfirmed: result.alreadyConfirmed,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
