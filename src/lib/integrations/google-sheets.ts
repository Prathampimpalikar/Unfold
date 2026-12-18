import "server-only";

import { sign } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { getBookingById } from "@/db/bookings";
import { query } from "@/db/client";
import { AppError, ConfigError } from "@/lib/server/errors";

const serviceAccountSchema = z.object({
  client_email: z.string().email(),
  private_key: z.string().min(20),
});

const tokenSchema = z.object({
  access_token: z.string(),
  expires_in: z.number().optional(),
});

let cachedToken: { value: string; expiresAt: number } | undefined;

function sheetRange(tab: string, columns: string): string {
  return `'${tab.replace(/'/g, "''")}'!${columns}`;
}

function googleConfig() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT;
  const sheetId = process.env.SHEET_ID;
  if (!raw || !sheetId) throw new ConfigError("Google Sheets is not configured.");
  try {
    const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    return {
      account: serviceAccountSchema.parse(JSON.parse(json)),
      sheetId,
      tab: process.env.GOOGLE_SHEET_TAB ?? "Sheet1",
    };
  } catch {
    throw new ConfigError("Google service-account configuration is invalid.");
  }
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

async function getGoogleAccessToken(account: z.output<typeof serviceAccountSchema>): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const unsigned = `${header}.${claims}`;
  const signature = sign("RSA-SHA256", Buffer.from(unsigned), account.private_key).toString("base64url");
  const assertion = `${unsigned}.${signature}`;

  let response: Response;
  try {
    response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch {
    throw new AppError("Google authentication is temporarily unavailable.", 502, "sheets_unavailable");
  }
  if (!response.ok) throw new AppError("Google authentication failed.", 502, "sheets_unavailable");
  const token = tokenSchema.parse(await response.json());
  cachedToken = {
    value: token.access_token,
    expiresAt: Date.now() + (token.expires_in ?? 3600) * 1000,
  };
  return token.access_token;
}

async function sheetsFetch(path: string, accessToken: string, init: RequestInit = {}): Promise<Response> {
  const { sheetId } = googleConfig();
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...init.headers },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!response.ok) throw new AppError("Google Sheets request failed.", 502, "sheets_unavailable");
  return response;
}

async function claimSheetSync(bookingId: string): Promise<boolean> {
  const result = await query(
    `UPDATE bookings
     SET sheet_sync_status = 'syncing', sheet_sync_attempts = sheet_sync_attempts + 1, updated_at = now()
     WHERE id = $1 AND status = 'confirmed' AND (
       sheet_sync_status IN ('pending', 'failed')
       OR (sheet_sync_status = 'syncing' AND updated_at < now() - interval '15 minutes')
     )
     RETURNING id`,
    [bookingId],
  );
  return Boolean(result.rowCount);
}

async function finishSheetSync(bookingId: string, status: "synced" | "failed"): Promise<void> {
  await query(
    `UPDATE bookings
     SET sheet_sync_status = $2,
         sheet_synced_at = CASE WHEN $2 = 'synced' THEN now() ELSE sheet_synced_at END,
         updated_at = now()
     WHERE id = $1`,
    [bookingId, status],
  );
}

export async function syncBookingToSheet(bookingId: string): Promise<"synced" | "already_synced" | "skipped"> {
  if (!(await claimSheetSync(bookingId))) return "skipped";
  try {
    const config = googleConfig();
    const booking = await getBookingById(bookingId);
    if (!booking || booking.status !== "confirmed" || !booking.razorpay_payment_id) {
      await finishSheetSync(bookingId, "failed");
      return "skipped";
    }

    const accessToken = await getGoogleAccessToken(config.account);
    const idRange = sheetRange(config.tab, "B:B");
    const existingResponse = await sheetsFetch(`/values/${encodeURIComponent(idRange)}`, accessToken);
    const existing = z.object({ values: z.array(z.array(z.string())).optional() }).parse(await existingResponse.json());
    const alreadyPresent = existing.values?.some((row) => row[0] === booking.booking_reference) ?? false;

    if (!alreadyPresent) {
      const range = sheetRange(config.tab, "A:M");
      const row = [
        (booking.confirmed_at ?? new Date()).toISOString(),
        booking.booking_reference,
        booking.full_name,
        booking.email,
        booking.phone,
        String(booking.age),
        booking.dob,
        booking.guardian_name ?? "",
        booking.guardian_phone ?? "",
        booking.guardian_consent ? "Yes" : "",
        booking.razorpay_payment_id,
        (booking.amount_in_paise / 100).toFixed(2),
        "Confirmed",
      ];
      await sheetsFetch(
        `/values/${encodeURIComponent(range)}:append?valueInputVersion=RAW&insertDataOption=INSERT_ROWS`,
        accessToken,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ range, majorDimension: "ROWS", values: [row] }),
        },
      );
    }

    await finishSheetSync(bookingId, "synced");
    return alreadyPresent ? "already_synced" : "synced";
  } catch (error) {
    await finishSheetSync(bookingId, "failed").catch(() => undefined);
    throw error;
  }
}

export async function syncBookingToSheetWithRetry(bookingId: string): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const result = await syncBookingToSheet(bookingId);
      if (result !== "skipped") return;
      return;
    } catch {
      if (attempt === 3) {
        console.error("Google Sheets sync exhausted retries", { attempt });
        return;
      }
      await delay(300 * 2 ** (attempt - 1));
    }
  }
}
