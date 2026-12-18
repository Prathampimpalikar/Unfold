import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Instrument_Serif, Manrope } from "next/font/google";
import { theme } from "@/config/theme.config";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const brandVariables = {
  "--unfold-bone": theme.colors.bone,
  "--unfold-paper": theme.colors.paper,
  "--unfold-ink": theme.colors.ink,
  "--unfold-muted": theme.colors.muted,
  "--unfold-acid": theme.colors.acid,
  "--unfold-orange": theme.colors.orange,
  "--unfold-orange-ink": theme.colors.orangeInk,
  "--unfold-lavender": theme.colors.lavender,
  "--unfold-line": theme.colors.line,
  "--unfold-white": theme.colors.white,
  "--unfold-error": theme.colors.error,
  "--unfold-success": theme.colors.success,
  "--unfold-font-sans": theme.fonts.sans,
  "--unfold-font-serif": theme.fonts.serif,
} as CSSProperties;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "UNFOLD — Discover What's Within.",
    template: "%s — UNFOLD",
  },
  description:
    "A three-hour self-discovery and networking experience for different minds. Meaningful conversations, guided exploration and coffee.",
  applicationName: "UNFOLD",
  keywords: ["UNFOLD", "self-discovery", "networking", "creative community", "experiential event"],
  authors: [{ name: "UNFOLD" }],
  creator: "UNFOLD",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "UNFOLD",
    title: "UNFOLD — Discover What's Within.",
    description: "Your next big thing might start with a conversation.",
    images: [
      {
        url: theme.images.hero.src,
        width: 2720,
        height: 1530,
        alt: theme.images.hero.alt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "UNFOLD — Discover What's Within.",
    description: "Your next big thing might start with a conversation.",
    images: [theme.images.hero.src],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: theme.colors.ink,
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${instrument.variable}`} style={brandVariables}>
      <body>
        <a
          href="#main-content"
          className="fixed left-4 top-3 z-[200] -translate-y-24 rounded-full bg-acid px-5 py-3 text-sm font-bold text-ink transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
        <div className="grain-overlay" aria-hidden="true" />
      </body>
    </html>
  );
}
