import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";
const forceHttpsHeaders =
  isProduction && (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").startsWith("https://");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Permissions-Policy",
    value:
      'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")',
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self' https://arena.ai https://*.arena.ai https://*.e2b.app",
      "object-src 'none'",
      "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://api.razorpay.com https://cdn.razorpay.com",
      "font-src 'self' data:",
      "connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://cdn.razorpay.com",
      "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
      ...(forceHttpsHeaders ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
  ...(forceHttpsHeaders
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
