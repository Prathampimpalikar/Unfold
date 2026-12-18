import type { Metadata } from "next";
import { EventDetails } from "@/components/landing/event-details";
import { Hero } from "@/components/landing/hero";
import { SiteHeader } from "@/components/landing/site-header";
import { eventConfig } from "@/config/event.config";
import { theme } from "@/config/theme.config";

export const metadata: Metadata = {
  title: "UNFOLD — Discover What's Within.",
  description:
    "Your next big thing might start with a conversation. Join UNFOLD for three hours of self-discovery, guided exploration and meaningful networking.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "UNFOLD",
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    description: theme.brand.tagline,
  };

  const eventStructuredData = eventConfig.date.iso
    ? {
        "@context": "https://schema.org",
        "@type": "Event",
        name: "UNFOLD — Discover What's Within.",
        description: "A three-hour self-discovery and networking experience.",
        startDate: eventConfig.date.iso,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        location: {
          "@type": "Place",
          name: eventConfig.venue.name,
          address: eventConfig.venue.address,
        },
        offers: eventConfig.fee.amountInPaise
          ? {
              "@type": "Offer",
              price: eventConfig.fee.amountInPaise / 100,
              priceCurrency: eventConfig.fee.currency,
              availability: "https://schema.org/LimitedAvailability",
              url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/register`,
            }
          : undefined,
        organizer: { "@type": "Organization", name: "UNFOLD" },
      }
    : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      {eventStructuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(eventStructuredData) }} />
      ) : null}
      <SiteHeader />
      <main id="main-content">
        <Hero />
        <EventDetails />
      </main>
    </>
  );
}
