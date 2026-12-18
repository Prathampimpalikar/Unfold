import { z } from "zod";
import {
  confirmVerifiedPayment,
  hasProcessedWebhook,
  markWebhookProcessed,
} from "@/db/bookings";
import { razorpayWebhookSchema, verifyWebhookSignature } from "@/lib/payments/razorpay";
import { errorResponse, noStoreJson, readTextBody } from "@/lib/security/http";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { scheduleConfirmationTasks } from "@/lib/server/confirmation-tasks";
import { AppError } from "@/lib/server/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const envelopeSchema = z.object({
  id: z.string().optional(),
  event: z.string(),
  payload: z.unknown(),
});

export async function POST(request: Request) {
  try {
    await consumeRateLimit(request, "razorpay-webhook", 240, 60);
    // Razorpay signs the exact raw bytes; do not parse before verifying.
    const rawBody = await readTextBody(request, 32_768);
    if (!verifyWebhookSignature(rawBody, request.headers.get("x-razorpay-signature"))) {
      throw new AppError("Invalid webhook signature.", 401, "invalid_signature");
    }

    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      throw new AppError("Invalid webhook JSON.", 400, "invalid_webhook");
    }
    const envelope = envelopeSchema.parse(json);
    if (envelope.event !== "payment.captured") return noStoreJson({ received: true, ignored: true });

    const parsed = razorpayWebhookSchema.safeParse(json);
    if (!parsed.success) throw new AppError("Invalid captured-payment webhook.", 400, "invalid_webhook");
    const eventId = parsed.data.id;
    if (eventId && (await hasProcessedWebhook(eventId))) {
      return noStoreJson({ received: true, duplicate: true });
    }

    const payment = parsed.data.payload.payment.entity;
    if (payment.status !== "captured") return noStoreJson({ received: true, ignored: true });

    const result = await confirmVerifiedPayment({
      orderId: payment.order_id,
      paymentId: payment.id,
      amountInPaise: payment.amount,
      currency: payment.currency,
    });

    if (result.confirmed || result.alreadyConfirmed) scheduleConfirmationTasks(result.booking.id);
    if (eventId) await markWebhookProcessed(eventId, envelope.event);

    return noStoreJson({
      received: true,
      status: result.needsReview ? "payment_review" : "confirmed",
      duplicate: result.alreadyConfirmed,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
