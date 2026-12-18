import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { ConfigError, PaymentError } from "@/lib/server/errors";

const orderSchema = z.object({
  id: z.string(),
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  status: z.string(),
  receipt: z.string().optional(),
});

export const paymentEntitySchema = z.object({
  id: z.string(),
  order_id: z.string(),
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  status: z.string(),
  captured: z.boolean().optional(),
});

export const razorpayWebhookSchema = z.object({
  id: z.string().optional(),
  event: z.string(),
  payload: z.object({
    payment: z.object({ entity: paymentEntitySchema }),
  }),
});

export type RazorpayOrder = z.output<typeof orderSchema>;
export type RazorpayPayment = z.output<typeof paymentEntitySchema>;

function credentials(): { keyId: string; keySecret: string } {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new ConfigError("Payments are not configured yet.");
  return { keyId, keySecret };
}

async function razorpayRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  const { keyId, keySecret } = credentials();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`);
  headers.set("Accept", "application/json");

  let response: Response;
  try {
    response = await fetch(`https://api.razorpay.com${path}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new PaymentError("The payment service is temporarily unreachable. Please try again.", 502);
  }

  if (!response.ok) {
    throw new PaymentError("The payment service couldn’t complete that request. Please try again.", 502);
  }

  try {
    return schema.parse(await response.json());
  } catch {
    throw new PaymentError("The payment service returned an invalid response.", 502);
  }
}

export async function createRazorpayOrder(input: {
  amountInPaise: number;
  currency: string;
  receipt: string;
  bookingId: string;
}): Promise<RazorpayOrder> {
  return razorpayRequest("/v1/orders", orderSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amountInPaise,
      currency: input.currency,
      receipt: input.receipt.slice(0, 40),
      notes: { booking_id: input.bookingId, event: "UNFOLD" },
    }),
  });
}

export async function getRazorpayPayment(paymentId: string): Promise<RazorpayPayment> {
  return razorpayRequest(`/v1/payments/${encodeURIComponent(paymentId)}`, paymentEntitySchema);
}

export async function captureRazorpayPayment(input: {
  paymentId: string;
  amountInPaise: number;
  currency: string;
}): Promise<RazorpayPayment> {
  return razorpayRequest(
    `/v1/payments/${encodeURIComponent(input.paymentId)}/capture`,
    paymentEntitySchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        amount: String(input.amountInPaise),
        currency: input.currency,
      }),
    },
  );
}

function signaturesMatch(received: string, expected: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(received)) return false;
  const left = Buffer.from(received.toLowerCase(), "hex");
  const right = Buffer.from(expected, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

export function verifyCheckoutSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { keySecret } = credentials();
  const expected = createHmac("sha256", keySecret)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest("hex");
  return signaturesMatch(input.signature, expected);
}

export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw new ConfigError("Razorpay webhooks are not configured.");
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return signaturesMatch(signature, expected);
}
