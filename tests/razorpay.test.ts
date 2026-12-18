import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/payments/razorpay";

beforeEach(() => {
  process.env.RAZORPAY_KEY_ID = "rzp_test_key";
  process.env.RAZORPAY_KEY_SECRET = "checkout-secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "webhook-secret";
});

describe("Razorpay signatures", () => {
  it("verifies order_id|payment_id with the Checkout secret", () => {
    const signature = createHmac("sha256", "checkout-secret")
      .update("order_123|pay_456")
      .digest("hex");
    expect(verifyCheckoutSignature({ orderId: "order_123", paymentId: "pay_456", signature })).toBe(true);
    expect(verifyCheckoutSignature({ orderId: "order_999", paymentId: "pay_456", signature })).toBe(false);
    expect(verifyCheckoutSignature({ orderId: "order_123", paymentId: "pay_456", signature: "00" })).toBe(false);
  });

  it("verifies the exact raw webhook body", () => {
    const body = '{"event":"payment.captured","payload":{}}';
    const signature = createHmac("sha256", "webhook-secret").update(body).digest("hex");
    expect(verifyWebhookSignature(body, signature)).toBe(true);
    expect(verifyWebhookSignature(`${body} `, signature)).toBe(false);
    expect(verifyWebhookSignature(body, null)).toBe(false);
  });
});
