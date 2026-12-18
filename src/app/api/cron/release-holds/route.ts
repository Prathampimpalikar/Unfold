import { releaseAllExpiredHolds } from "@/db/bookings";
import { query } from "@/db/client";
import { assertCronAuthorized } from "@/lib/security/cron";
import { errorResponse, noStoreJson } from "@/lib/security/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    assertCronAuthorized(request);
    const released = await releaseAllExpiredHolds();
    await query("DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'");
    await query("DELETE FROM processed_webhooks WHERE processed_at < now() - interval '30 days'");
    return noStoreJson({ ok: true, released });
  } catch (error) {
    return errorResponse(error);
  }
}
