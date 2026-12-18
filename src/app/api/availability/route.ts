import { eventConfig } from "@/config/event.config";
import { getAvailability } from "@/db/bookings";
import { errorResponse, noStoreJson } from "@/lib/security/http";
import { consumeRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    // TBA is a valid public launch state and does not require database access.
    if (eventConfig.seatCount === null) return noStoreJson(await getAvailability());
    await consumeRateLimit(request, "availability", 60, 60);
    return noStoreJson(await getAvailability());
  } catch (error) {
    return errorResponse(error);
  }
}
