import { z } from "zod";
import { eventConfig, formatEventDate } from "@/config/event.config";
import { getConfirmedBookingWithToken } from "@/db/bookings";
import { errorResponse, noStoreJson } from "@/lib/security/http";
import { consumeRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ bookingId: string }> },
) {
  try {
    const { bookingId } = await context.params;
    const id = z.uuid().parse(bookingId);
    const token = z.string().min(20).max(100).parse(new URL(request.url).searchParams.get("token"));
    await consumeRateLimit(request, "confirmation", 30, 60);
    const booking = await getConfirmedBookingWithToken(id, token);
    const amount = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: booking.currency,
      maximumFractionDigits: 0,
    }).format(booking.amount_in_paise / 100);

    return noStoreJson({
      status: booking.status,
      booking: {
        id: booking.booking_reference,
        fullName: booking.full_name,
        email: booking.email,
        age: booking.age,
        occupation: booking.occupation,
        confirmedAt: booking.confirmed_at,
      },
      payment: { amount, currency: booking.currency },
      event: {
        name: eventConfig.name,
        edition: eventConfig.edition,
        durationHours: eventConfig.durationHours,
        date: formatEventDate(),
        venue: eventConfig.venue.name,
        address: eventConfig.venue.address,
      },
      emailStatus: booking.email_status,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
