import "server-only";

import { createHash } from "node:crypto";
import { getPool } from "@/db/client";
import { AppError } from "@/lib/server/errors";

/** Postgres-backed fixed-window limiting works across serverless instances. */
export async function consumeRateLimit(
  request: Request,
  route: string,
  limit = 12,
  windowSeconds = 60,
): Promise<void> {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT ?? process.env.RAZORPAY_KEY_SECRET ?? "local-development-only";
  const bucket = createHash("sha256").update(`${route}:${ip}:${salt}`).digest("hex");
  const windowStart = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000);

  const result = await getPool().query<{ request_count: number }>(
    `INSERT INTO rate_limits (bucket_key, window_start, request_count)
     VALUES ($1, $2, 1)
     ON CONFLICT (bucket_key, window_start)
     DO UPDATE SET request_count = rate_limits.request_count + 1
     RETURNING request_count`,
    [bucket, windowStart],
  );

  if ((result.rows[0]?.request_count ?? 0) > limit) {
    throw new AppError("Too many attempts. Please wait a minute and try again.", 429, "rate_limited");
  }
}
