import "server-only";

import { NextResponse } from "next/server";
import { AppError, toPublicError } from "@/lib/server/errors";

export function assertSameOrigin(request: Request): void {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new AppError("JSON requests only.", 415, "unsupported_media_type");
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    throw new AppError("Cross-site requests are not allowed.", 403, "csrf_rejected");
  }

  const origin = request.headers.get("origin");
  if (origin) {
    const expectedHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      throw new AppError("Invalid request origin.", 403, "csrf_rejected");
    }
    if (!expectedHost || originHost !== expectedHost) {
      throw new AppError("Cross-site requests are not allowed.", 403, "csrf_rejected");
    }
  }
}

export async function readTextBody(request: Request, maxBytes = 16_384): Promise<string> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > maxBytes) {
    throw new AppError("Request is too large.", 413, "payload_too_large");
  }
  const body = await request.text();
  if (Buffer.byteLength(body, "utf8") > maxBytes) {
    throw new AppError("Request is too large.", 413, "payload_too_large");
  }
  return body;
}

export async function readJsonBody(request: Request, maxBytes = 16_384): Promise<unknown> {
  const body = await readTextBody(request, maxBytes);
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new AppError("Invalid JSON body.", 400, "invalid_json");
  }
}

export function errorResponse(error: unknown): NextResponse {
  const publicError = toPublicError(error);
  if (publicError.statusCode >= 500 && !(error instanceof AppError)) {
    // Only a generic event name is logged. Never log request bodies or PII.
    console.error("UNFOLD request failed", { code: publicError.code });
  }
  return NextResponse.json(
    {
      error: {
        code: publicError.code,
        message: publicError.message,
        ...(publicError.fieldErrors ? { fields: publicError.fieldErrors } : {}),
      },
    },
    {
      status: publicError.statusCode,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export function noStoreJson(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}
