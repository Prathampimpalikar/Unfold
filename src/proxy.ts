import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Enforce HTTPS at the edge in production; local HTTP development is exempt. */
export function proxy(request: NextRequest) {
  const forwardedProtocol = request.headers.get("x-forwarded-proto");
  const protocol = forwardedProtocol?.split(",")[0] ?? request.nextUrl.protocol.replace(":", "");
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost ?? request.headers.get("host") ?? request.nextUrl.host;
  const hostname = (host.startsWith("[") ? host.slice(1, host.indexOf("]")) : host.split(":")[0])?.toLowerCase();
  const isLocal = ["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(hostname ?? "");

  if (process.env.NODE_ENV === "production" && protocol === "http" && !isLocal) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.host = host;
    if (url.port === "80") url.port = "";
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
