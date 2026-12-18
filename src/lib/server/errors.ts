import "server-only";

import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 500,
    public readonly code = "internal_error",
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class ConfigError extends AppError {
  constructor(message = "Reservations are not configured yet. Please check back soon.") {
    super(message, 503, "not_configured");
  }
}

export class SoldOutError extends AppError {
  constructor() {
    super("This edition is sold out. Join the waitlist and we’ll let you know if a spot opens.", 409, "sold_out");
  }
}

export class DuplicateRegistrationError extends AppError {
  constructor() {
    super("This email or phone is already registered for UNFOLD. Check your confirmation email or contact us for help.", 409, "duplicate_registration");
  }
}

export class PaymentError extends AppError {
  constructor(message = "We couldn’t verify that payment. Please retry verification before paying again.", statusCode = 402) {
    super(message, statusCode, "payment_verification_failed");
  }
}

export function toPublicError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) {
    const fields: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const field = String(issue.path[0] ?? "form");
      fields[field] = [...(fields[field] ?? []), issue.message];
    }
    return new AppError("Please check the request and try again.", 400, "validation_error", fields);
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
    const constraint = "constraint" in error ? String(error.constraint) : "";
    if (constraint.includes("active") || constraint.includes("booking_reference")) {
      return new DuplicateRegistrationError();
    }
    return new AppError("That request conflicts with an existing record. Please try again.", 409, "conflict");
  }
  // Unknown errors are deliberately not returned to clients; they may contain PII.
  return new AppError("Something went wrong on our side. Please try again.", 500, "internal_error");
}
