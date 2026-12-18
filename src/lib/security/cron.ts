import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/server/errors";

export function assertCronAuthorized(request: Request): void {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new AppError("Cron is not configured.", 503, "not_configured");
  const received = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const left = createHash("sha256").update(received).digest();
  const right = createHash("sha256").update(expected).digest();
  if (!timingSafeEqual(left, right)) throw new AppError("Unauthorized.", 401, "unauthorized");
}
