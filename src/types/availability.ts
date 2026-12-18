export interface AvailabilityState {
  status: "available" | "low" | "sold_out" | "unconfigured";
  availableSeats: number | null;
  totalSeats: number | null;
  confirmedSeats: number | null;
  activeHolds: number | null;
  holdMinutes: number;
}
