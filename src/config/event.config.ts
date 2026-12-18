import { theme } from "./theme.config";

export const TBA = "To Be Announced";

/**
 * Single source of truth for event facts and server-side pricing/inventory.
 * Null amount/seat values intentionally disable payment until launch details
 * are supplied. The client never provides an amount or seat count.
 */
export const eventConfig = {
  id: "unfold-volume-01",
  name: "UNFOLD",
  edition: "Volume 01",
  durationHours: 3,
  ageRange: { min: 16, max: 35 },
  date: {
    iso: null as string | null, // Example: "2027-02-21T10:00:00+05:30"
    label: TBA,
    timezone: "Asia/Kolkata",
  },
  venue: {
    name: TBA,
    address: TBA,
    mapUrl: null as string | null,
  },
  fee: {
    amountInPaise: null as number | null, // Example: 149900 for ₹1,499
    currency: "INR",
    label: TBA,
  },
  seatCount: null as number | null, // Example: 40; must match the migrated inventory
  seatHoldMinutes: 10,
  host: {
    name: TBA,
    role: TBA,
    bio: TBA,
    photo: theme.images.host.src as string,
    photoAlt: theme.images.host.alt as string,
  },
  registration: {
    waitlistEmail: theme.contact.email,
    occupations: [
      { value: "designer", label: "Designer" },
      { value: "developer", label: "Developer" },
      { value: "marketer", label: "Marketer" },
      { value: "student", label: "Student" },
      { value: "entrepreneur", label: "Entrepreneur" },
      { value: "creator", label: "Creator" },
      { value: "curious", label: "Curious individual" },
      { value: "other", label: "Something else" },
    ],
  },
} as const;

export type EventConfig = typeof eventConfig;

export function formatEventFee(config: EventConfig = eventConfig): string {
  if (config.fee.amountInPaise === null) return config.fee.label;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: config.fee.currency,
    maximumFractionDigits: 0,
  }).format(config.fee.amountInPaise / 100);
}

export function formatEventDate(config: EventConfig = eventConfig): string {
  if (!config.date.iso) return config.date.label;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: config.date.timezone,
  }).format(new Date(config.date.iso));
}

export function formatEventDateOnly(config: EventConfig = eventConfig): string {
  if (!config.date.iso) return config.date.label;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeZone: config.date.timezone,
  }).format(new Date(config.date.iso));
}

export function formatEventTime(config: EventConfig = eventConfig): string {
  if (!config.date.iso) return TBA;
  return new Intl.DateTimeFormat("en-IN", {
    timeStyle: "short",
    timeZone: config.date.timezone,
  }).format(new Date(config.date.iso));
}
