import "server-only";

import { after } from "next/server";
import { sendConfirmationEmailWithRetry } from "@/lib/integrations/confirmation-email";
import { syncBookingToSheetWithRetry } from "@/lib/integrations/google-sheets";

export async function runConfirmationTasks(bookingId: string): Promise<void> {
  const results = await Promise.allSettled([
    syncBookingToSheetWithRetry(bookingId),
    sendConfirmationEmailWithRetry(bookingId),
  ]);
  for (const result of results) {
    if (result.status === "rejected") console.error("Post-confirmation task failed", { code: "task_failed" });
  }
}

/** Next.js keeps the work alive after the payment response is sent. */
export function scheduleConfirmationTasks(bookingId: string): void {
  after(() => runConfirmationTasks(bookingId));
}
