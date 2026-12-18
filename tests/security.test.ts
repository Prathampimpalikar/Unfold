import { describe, expect, it } from "vitest";
import { assertSameOrigin, readTextBody } from "@/lib/security/http";

function request(headers: Record<string, string>, body = "{}") {
  return new Request("https://unfold.test/api/registration", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}

describe("request security", () => {
  it("accepts same-origin JSON requests", () => {
    expect(() =>
      assertSameOrigin(request({ origin: "https://unfold.test", "x-forwarded-host": "unfold.test" })),
    ).not.toThrow();
  });

  it("rejects cross-site origins and fetch metadata", () => {
    expect(() =>
      assertSameOrigin(request({ origin: "https://evil.test", "x-forwarded-host": "unfold.test" })),
    ).toThrow(/Cross-site/);
    expect(() => assertSameOrigin(request({ "sec-fetch-site": "cross-site" }))).toThrow(/Cross-site/);
  });

  it("rejects non-JSON content types", () => {
    const form = new Request("https://unfold.test/api/registration", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "name=test",
    });
    expect(() => assertSameOrigin(form)).toThrow(/JSON/);
  });

  it("limits request body size", async () => {
    await expect(readTextBody(request({}, "x".repeat(17_000)))).rejects.toThrow(/too large/);
  });
});
