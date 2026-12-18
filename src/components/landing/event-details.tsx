import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, MapPin, Ticket } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Reveal } from "@/components/motion/reveal";
import { ReserveLink } from "@/components/ui/reserve-link";
import {
  eventConfig,
  formatEventDateOnly,
  formatEventFee,
  formatEventTime,
  TBA,
} from "@/config/event.config";
import { theme } from "@/config/theme.config";

const placeQuery = [eventConfig.venue.name, eventConfig.venue.address]
  .filter((value) => value !== TBA)
  .join(", ");
const venueMapUrl =
  eventConfig.venue.mapUrl ??
  (placeQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery)}` : null);

const details = [
  {
    label: "Date",
    value: formatEventDateOnly(),
    note: eventConfig.date.iso ? eventConfig.date.timezone : "Date will be announced soon",
    icon: CalendarDays,
    href: null,
  },
  {
    label: "Start time",
    value: formatEventTime(),
    note: eventConfig.date.iso ? eventConfig.date.timezone : "Time will be announced with the date",
    icon: Clock3,
    href: null,
  },
  {
    label: "Venue / location",
    value: eventConfig.venue.name,
    note: eventConfig.venue.address !== TBA
      ? eventConfig.venue.address
      : "Google Maps link will be available when confirmed",
    icon: MapPin,
    href: venueMapUrl,
  },
  {
    label: "Price",
    value: formatEventFee(),
    note: eventConfig.fee.amountInPaise !== null ? "Per attendee" : "Price will be announced soon",
    icon: Ticket,
    href: null,
  },
] as const;

export function EventDetails() {
  return (
    <section id="details" aria-labelledby="details-title" className="relative overflow-hidden bg-[#15141a] text-bone">
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_0%,rgba(111,54,143,.18),transparent_42%),radial-gradient(ellipse_at_90%_20%,rgba(227,74,112,.1),transparent_38%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex min-h-[78svh] max-w-[1600px] flex-col justify-between px-5 pb-16 pt-24 sm:px-8 lg:px-12 lg:pb-20">
        <div>
          <Reveal>
            <div className="mb-6 flex items-center gap-4 text-xs font-bold uppercase tracking-[0.18em] text-bone/55">
              <span>02 / 02</span>
              <span className="h-px w-12 bg-bone/30" />
              <span>Event details</span>
            </div>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <h2
                id="details-title"
                className="editorial-balance max-w-4xl font-serif text-[clamp(3rem,7vw,6.8rem)] leading-[0.9] tracking-[-0.05em]"
              >
                Upcoming Event Details
              </h2>
            </div>
          </Reveal>

          <Reveal className="mt-10 lg:mt-14" delay={0.1}>
            <dl className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
              {details.map(({ label, value, note, icon: Icon, href }) => (
                <div
                  key={label}
                  className="min-h-28 rounded-xl border border-white/10 bg-white/[0.045] p-2.5 transition-colors hover:border-white/20 hover:bg-white/[0.07] sm:min-h-32 sm:rounded-2xl sm:p-3 xl:min-h-40 xl:p-4"
                >
                  <dt className="flex items-center gap-2 text-[0.62rem] font-bold uppercase tracking-[0.1em] text-bone/55 sm:gap-3 sm:text-xs sm:tracking-[0.16em]">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lavender/10 text-lavender sm:h-9 sm:w-9">
                      <Icon aria-hidden="true" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.8} />
                    </span>
                    {label}
                  </dt>
                  <dd className="mt-3 text-sm font-semibold leading-snug text-bone sm:mt-4 sm:text-lg xl:text-xl">
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 transition-colors hover:text-lavender"
                      >
                        {value}
                        <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                      </a>
                    ) : (
                      value
                    )}
                  </dd>
                  <dd className="mt-1 text-[0.68rem] leading-relaxed text-bone/45 sm:mt-2 sm:text-xs">{note}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal className="mt-9 flex flex-col gap-6 border-t border-white/10 pt-7 sm:flex-row sm:items-center sm:justify-between" delay={0.14}>
            <p className="max-w-md text-sm leading-relaxed text-bone/60">
              Have questions? Get in touch before reserving your spot.
            </p>
            <ReserveLink className="!bg-[#7651b5] !text-white min-h-14 self-end px-8 py-4 text-base hover:!bg-[#604091] hover:!text-white sm:ml-auto" />
          </Reveal>
        </div>
      </div>

      <footer className="relative border-t border-white/10 bg-[#0f0e12] px-5 py-8 text-bone sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Logo light />
            <p className="mt-2 text-[0.65rem] uppercase tracking-[0.16em] text-bone/50">Discover What&apos;s Within.</p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-bone/60">
            <a className="transition-colors hover:text-acid" href={theme.contact.instagram} target="_blank" rel="noreferrer">
              Instagram <span aria-hidden="true">↗</span>
            </a>
            <a className="transition-colors hover:text-acid" href={`mailto:${theme.contact.email}`}>Contact</a>
            <Link className="transition-colors hover:text-acid" href="/privacy">Privacy Policy</Link>
            <Link className="transition-colors hover:text-acid" href="/terms">Terms</Link>
          </nav>
          <p className="text-[0.65rem] uppercase tracking-[0.14em] text-bone/50">© UNFOLD {new Date().getFullYear()}</p>
        </div>
      </footer>
    </section>
  );
}
