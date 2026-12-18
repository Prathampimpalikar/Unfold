import "server-only";

import { setTimeout as delay } from "node:timers/promises";
import { getBookingById } from "@/db/bookings";
import { query } from "@/db/client";
import { eventConfig, formatEventDate } from "@/config/event.config";
import { AppError, ConfigError } from "@/lib/server/errors";

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" };
    return entities[character] ?? character;
  });
}

async function claimEmail(bookingId: string): Promise<boolean> {
  const result = await query(
    `UPDATE bookings
     SET email_status = 'sending', email_attempts = email_attempts + 1, updated_at = now()
     WHERE id = $1 AND status = 'confirmed' AND (
       email_status IN ('pending', 'failed')
       OR (email_status = 'sending' AND updated_at < now() - interval '15 minutes')
     )
     RETURNING id`,
    [bookingId],
  );
  return Boolean(result.rowCount);
}

async function finishEmail(bookingId: string, status: "sent" | "failed"): Promise<void> {
  await query(
    `UPDATE bookings
     SET email_status = $2,
         email_sent_at = CASE WHEN $2 = 'sent' THEN now() ELSE email_sent_at END,
         updated_at = now()
     WHERE id = $1`,
    [bookingId, status],
  );
}

export async function sendConfirmationEmail(bookingId: string): Promise<"sent" | "skipped"> {
  if (!(await claimEmail(bookingId))) return "skipped";
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!apiKey || !from) throw new ConfigError("Confirmation email is not configured.");
    const booking = await getBookingById(bookingId);
    if (!booking || booking.status !== "confirmed") {
      await finishEmail(bookingId, "failed");
      return "skipped";
    }

    const name = escapeHtml(booking.full_name);
    const reference = escapeHtml(booking.booking_reference);
    const date = escapeHtml(formatEventDate());
    const venue = escapeHtml(eventConfig.venue.name);
    const paidAmount = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: booking.currency,
      maximumFractionDigits: 0,
    }).format(booking.amount_in_paise / 100);
    const fee = escapeHtml(paidAmount);
    const text = [
      `Hi ${booking.full_name},`,
      "",
      "Your UNFOLD spot is confirmed.",
      `Booking ID: ${booking.booking_reference}`,
      `Date: ${formatEventDate()}`,
      `Venue: ${eventConfig.venue.name}`,
      `Fee paid: ${paidAmount}`,
      "",
      "Next steps: save this email, watch for event updates, and bring a photo ID. If you are under 18, your guardian should retain this confirmation.",
      "",
      "See you inside,",
      "UNFOLD",
    ].join("\n");
    const html = `<!doctype html><html><body style="margin:0;background:#f2f0e8;color:#181816;font-family:Arial,sans-serif"><div style="max-width:560px;margin:auto;padding:40px 24px"><div style="font-size:28px;font-weight:800;letter-spacing:-2px">UNFOLD <span style="color:#f07145">✳</span></div><p style="margin-top:40px;color:#6f6e66;font-size:12px;text-transform:uppercase;letter-spacing:2px">You’re confirmed</p><h1 style="font-family:Georgia,serif;font-size:42px;font-weight:400;line-height:1.05">Hi ${name},<br>your spot is unlocked.</h1><div style="margin:28px 0;padding:20px;border:1px solid #d8d5cb;border-radius:12px;background:#faf9f5"><p style="margin:0 0 8px"><strong>Booking ID</strong><br>${reference}</p><p style="margin:16px 0 8px"><strong>Date</strong><br>${date}</p><p style="margin:16px 0 8px"><strong>Venue</strong><br>${venue}</p><p style="margin:16px 0 0"><strong>Fee paid</strong><br>${fee}</p></div><p style="font-size:14px;line-height:1.7">Save this email and watch for event updates. Bring a photo ID. If you are under 18, your guardian should retain this confirmation.</p><p style="margin-top:32px;font-size:14px">See you inside,<br><strong>UNFOLD</strong></p></div></body></html>`;

    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [booking.email],
          subject: `Your UNFOLD spot is confirmed · ${booking.booking_reference}`,
          html,
          text,
        }),
        signal: AbortSignal.timeout(12_000),
        cache: "no-store",
      });
    } catch {
      throw new AppError("Email provider is temporarily unreachable.", 502, "email_unavailable");
    }
    if (!response.ok) throw new AppError("Confirmation email could not be sent.", 502, "email_unavailable");
    await finishEmail(bookingId, "sent");
    return "sent";
  } catch (error) {
    await finishEmail(bookingId, "failed").catch(() => undefined);
    throw error;
  }
}

export async function sendConfirmationEmailWithRetry(bookingId: string): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await sendConfirmationEmail(bookingId);
      return;
    } catch {
      if (attempt === 3) {
        console.error("Confirmation email exhausted retries", { attempt });
        return;
      }
      await delay(400 * 2 ** (attempt - 1));
    }
  }
}
