import { theme } from "@/config/theme.config";
import type { AvailabilityState } from "@/types/availability";

export function SeatAvailability({
  availability,
  loading,
  error,
}: {
  availability: AvailabilityState | null;
  loading: boolean;
  error: boolean;
}) {
  let message = "Checking live availability…";
  let tone = "bg-ink/30";
  if (error) {
    message = "Live availability is temporarily unavailable.";
    tone = "bg-orange";
  } else if (availability) {
    switch (availability.status) {
      case "available":
        message = `${availability.availableSeats} of ${availability.totalSeats} spots available`;
        tone = "bg-success";
        break;
      case "low":
        message = `Only ${availability.availableSeats} spots left`;
        tone = "bg-orange";
        break;
      case "sold_out":
        message = "Sold out — join the waitlist";
        tone = "bg-error";
        break;
      case "unconfigured":
        message = "Seat availability · To Be Announced";
        tone = "bg-ink/30";
        break;
    }
  }

  return (
    <div className="flex min-h-12 items-center justify-between gap-4 rounded-xl border border-ink/10 bg-paper px-4 py-3">
      <div className="flex items-center gap-3" role="status" aria-live="polite">
        <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
          {!loading && availability?.status === "available" ? (
            <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${tone} opacity-40`} />
          ) : null}
          <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${tone}`} />
        </span>
        <span className="text-xs font-bold sm:text-sm">{message}</span>
      </div>
      {availability?.status === "sold_out" ? (
        <a
          className="shrink-0 text-xs font-extrabold underline underline-offset-4"
          href={`mailto:${theme.contact.email}?subject=${encodeURIComponent("UNFOLD waitlist")}`}
        >
          Notify me
        </a>
      ) : (
        <span className="hidden text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted sm:inline">Live</span>
      )}
    </div>
  );
}
