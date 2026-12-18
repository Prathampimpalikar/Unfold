import { getConfirmationRetryIds } from "@/db/bookings";
import { assertCronAuthorized } from "@/lib/security/cron";
import { errorResponse, noStoreJson } from "@/lib/security/http";
import { runConfirmationTasks } from "@/lib/server/confirmation-tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  try {
    assertCronAuthorized(request);
    const ids = await getConfirmationRetryIds();
    await Promise.all(ids.map((id) => runConfirmationTasks(id)));
    return noStoreJson({ ok: true, attempted: ids.length });
  } catch (error) {
    return errorResponse(error);
  }
}
