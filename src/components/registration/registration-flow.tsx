"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, LoaderCircle, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FormField, describedBy } from "@/components/registration/form-field";
import { SeatAvailability } from "@/components/registration/seat-availability";
import { eventConfig, formatEventDate, formatEventFee } from "@/config/event.config";
import { theme } from "@/config/theme.config";
import type { AvailabilityState } from "@/types/availability";
import {
  getAgeReferenceDate,
  getRegistrationAge,
  isRealDate,
  validateRegistration,
} from "@/lib/validation/registration";

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  dob: string;
  occupation: string;
  guardianName: string;
  guardianPhone: string;
  guardianConsent: boolean;
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

interface ActiveBooking {
  bookingId: string;
  bookingReference: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  holdExpiresAt: string;
  confirmationToken: string;
  participant: { fullName: string; email: string };
}

interface VerificationPayload {
  bookingId: string;
  orderId: string;
  paymentId: string;
  signature: string;
}

interface VerificationAttempt {
  payload: VerificationPayload;
  confirmationToken: string;
}

type PaymentPhase =
  | "idle"
  | "creating"
  | "checkout"
  | "verifying"
  | "cancelled"
  | "failed"
  | "pending"
  | "verification-retry"
  | "review";

const initialForm: FormState = {
  fullName: "",
  email: "",
  phone: "",
  dob: "",
  occupation: "",
  guardianName: "",
  guardianPhone: "",
  guardianConsent: false,
};

function money(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount / 100);
}

function countdown(expiresAt: string, now: number): string {
  if (!now) return "10:00";
  const seconds = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function RegistrationFlow() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [availability, setAvailability] = useState<AvailabilityState | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilityError, setAvailabilityError] = useState(false);
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(null);
  const [phase, setPhase] = useState<PaymentPhase>("idle");
  const [notice, setNotice] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [lastAttempt, setLastAttempt] = useState<VerificationAttempt | null>(null);
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [now, setNow] = useState(0);
  const verifyingRef = useRef(false);

  const configPending = eventConfig.fee.amountInPaise === null || eventConfig.seatCount === null;
  const age = form.dob && isRealDate(form.dob) ? getRegistrationAge(form.dob) : Number.NaN;
  const outsideAgeRange = Number.isFinite(age) && (age < eventConfig.ageRange.min || age > eventConfig.ageRange.max);
  const isMinor = Number.isFinite(age) && age >= eventConfig.ageRange.min && age < 18;
  const holdExpired = Boolean(activeBooking && now > 0 && new Date(activeBooking.holdExpiresAt).getTime() <= now);
  const formLocked = Boolean(activeBooking && !holdExpired);
  const soldOut = availability?.status === "sold_out" && !activeBooking;
  const busy = phase === "creating" || phase === "verifying";

  const refreshAvailability = useCallback(async () => {
    setAvailabilityLoading(true);
    try {
      const response = await fetch("/api/availability", { cache: "no-store" });
      if (!response.ok) throw new Error("availability");
      const data = (await response.json()) as AvailabilityState;
      setAvailability(data);
      setAvailabilityError(false);
    } catch {
      setAvailabilityError(true);
    } finally {
      setAvailabilityLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void refreshAvailability(), 0);
    const interval = window.setInterval(() => void refreshAvailability(), 30_000);
    window.addEventListener("focus", refreshAvailability);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshAvailability);
    };
  }, [refreshAvailability]);

  useEffect(() => {
    if (!activeBooking) return;
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [activeBooking]);

  useEffect(() => {
    if (!holdExpired || !activeBooking) return;
    const timeout = window.setTimeout(() => {
      setPhase("idle");
      setLastAttempt(null);
      setNotice({
        tone: "info",
        text: "Your previous seat hold expired. Your details are still here—submit again for a fresh hold.",
      });
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [holdExpired, activeBooking]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    if (phase === "idle") setNotice(null);
  };

  const verifyAttempt = async (attempt: VerificationAttempt) => {
    verifyingRef.current = true;
    setLastAttempt(attempt);
    setPhase("verifying");
    setNotice(null);
    try {
      const response = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(attempt.payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        status?: string;
        message?: string;
        error?: { message?: string; code?: string };
      };

      if (response.ok && data.status === "confirmed") {
        const query = new URLSearchParams({
          booking: attempt.payload.bookingId,
          token: attempt.confirmationToken,
        });
        router.push(`/register/confirmation?${query.toString()}`);
        return;
      }

      if (data.status === "payment_review") {
        setPhase("review");
        setNotice({ tone: "error", text: data.message ?? "Payment needs manual review. Please contact support." });
        return;
      }
      if (data.status === "pending") {
        setPhase("pending");
        setNotice({ tone: "info", text: data.message ?? "Payment is processing. Check again shortly." });
        return;
      }
      if (data.status === "failed") {
        setLastAttempt(null);
        setPhase("failed");
        setNotice({ tone: "error", text: data.message ?? "Payment failed. Your details are safe; please retry." });
        return;
      }

      const message = data.message ?? data.error?.message ?? "We couldn’t verify that payment. Retry verification before paying again.";
      if (data.error?.code === "invalid_signature") {
        setPhase("review");
        setNotice({ tone: "error", text: `${message} Please contact support; don’t pay again.` });
      } else {
        // Every non-definitive verification error retries verification, never Checkout.
        setPhase("verification-retry");
        setNotice({ tone: "error", text: message });
      }
    } catch {
      setPhase("verification-retry");
      setNotice({
        tone: "error",
        text: "We couldn’t reach the server. If you completed payment, don’t pay again—retry verification or check your confirmation shortly.",
      });
    } finally {
      verifyingRef.current = false;
    }
  };

  const openCheckout = (booking: ActiveBooking) => {
    if (verifyingRef.current) return;
    if (!window.Razorpay || !checkoutReady) {
      setPhase("failed");
      setNotice({
        tone: "error",
        text: "Secure Checkout couldn’t load. Check your connection, then retry payment. Your details and hold are safe.",
      });
      return;
    }

    setLastAttempt(null);
    setPhase("checkout");
    setNotice(null);
    const checkout = new window.Razorpay({
      key: booking.keyId,
      amount: booking.amount,
      currency: booking.currency,
      name: eventConfig.name,
      description: `${eventConfig.edition} · ${booking.bookingReference}`,
      order_id: booking.orderId,
      prefill: { name: booking.participant.fullName, email: booking.participant.email, contact: form.phone },
      notes: { bookingId: booking.bookingId, eventId: eventConfig.id },
      theme: { color: theme.colors.ink, backdrop_color: theme.colors.ink },
      retry: { enabled: false },
      modal: {
        ondismiss: () => {
          if (verifyingRef.current) return;
          setPhase("cancelled");
          setNotice({
            tone: "info",
            text: "Payment cancelled. Your details and current seat hold are still here; retry when you’re ready.",
          });
        },
      },
      handler: (response) => {
        void verifyAttempt({
          payload: {
            bookingId: booking.bookingId,
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          },
          confirmationToken: booking.confirmationToken,
        });
      },
    });
    checkout.on("payment.failed", () => {
      setLastAttempt(null);
      setPhase("failed");
      setNotice({ tone: "error", text: "Payment failed. Your details are safe; please retry when ready." });
    });
    checkout.open();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);

    if (activeBooking && !holdExpired) {
      openCheckout(activeBooking);
      return;
    }
    if (configPending) {
      setNotice({ tone: "info", text: "Reservations open when the final date, fee and seat count are announced." });
      return;
    }
    if (soldOut) {
      setNotice({ tone: "error", text: "This edition is sold out. Use the waitlist link above and we’ll notify you." });
      return;
    }

    const parsed = validateRegistration(form, getAgeReferenceDate());
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof FormState | undefined;
        if (field && !nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      const firstField = parsed.error.issues[0]?.path[0];
      if (typeof firstField === "string") {
        document.getElementById(`field-${firstField}`)?.focus();
      }
      setNotice({ tone: "error", text: "Please check the highlighted fields." });
      return;
    }

    setErrors({});
    setPhase("creating");
    try {
      const response = await fetch("/api/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => ({}))) as ActiveBooking & {
        error?: { message?: string; code?: string; fields?: Record<string, string[]> };
      };
      if (!response.ok) {
        if (data.error?.fields) {
          const serverErrors: FieldErrors = {};
          for (const [field, messages] of Object.entries(data.error.fields)) {
            serverErrors[field as keyof FormState] = messages[0];
          }
          setErrors(serverErrors);
        }
        setPhase("idle");
        setNotice({ tone: "error", text: data.error?.message ?? "We couldn’t create your reservation. Please try again." });
        if (data.error?.code === "sold_out") void refreshAvailability();
        return;
      }

      setActiveBooking(data);
      setLastAttempt(null);
      setPhase("checkout");
      void refreshAvailability();
      openCheckout(data);
    } catch {
      setPhase("idle");
      setNotice({ tone: "error", text: "We couldn’t reach the server. Your form data is safe; please try again." });
    }
  };

  const submitLabel = useMemo(() => {
    if (phase === "creating") return "Creating your secure order…";
    if (phase === "verifying") return "Verifying payment…";
    if (activeBooking && !holdExpired) return "Retry Secure Payment";
    if (configPending) return "Reservations Open Soon";
    if (soldOut) return "Sold Out";
    return "Continue to Secure Payment";
  }, [phase, activeBooking, holdExpired, configPending, soldOut]);

  const inputClass = "field";

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onReady={() => setCheckoutReady(true)}
        onError={() => setCheckoutReady(false)}
      />

      <div className="mb-8">
        <p className="mb-3 text-[0.65rem] font-extrabold uppercase tracking-[0.2em] text-orange-ink">Reservation · {eventConfig.edition}</p>
        <h1 className="font-serif text-6xl leading-[0.9] tracking-[-0.045em] sm:text-7xl">Save your spot.</h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">A few details now. One good conversation away.</p>
      </div>

      <div className="mb-8">
        <SeatAvailability availability={availability} loading={availabilityLoading} error={availabilityError} />
      </div>

      <form onSubmit={handleSubmit} noValidate aria-busy={busy} className="space-y-6">
        <fieldset disabled={formLocked || busy} className="space-y-5 disabled:opacity-70">
          <legend className="sr-only">Participant details</legend>
          <FormField id="field-fullName" label="Full name" error={errors.fullName}>
            <input
              id="field-fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              maxLength={80}
              className={inputClass}
              value={form.fullName}
              onChange={(event) => update("fullName", event.target.value)}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={describedBy("field-fullName", errors.fullName)}
              placeholder="Your full name"
            />
          </FormField>

          <FormField id="field-email" label="Email" error={errors.email}>
            <input
              id="field-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              maxLength={254}
              className={inputClass}
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={describedBy("field-email", errors.email)}
              placeholder="you@example.com"
            />
          </FormField>

          <FormField id="field-phone" label="Phone" error={errors.phone}>
            <input
              id="field-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              maxLength={24}
              className={inputClass}
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={describedBy("field-phone", errors.phone)}
              placeholder="+91 98765 43210"
            />
          </FormField>

          <FormField
            id="field-dob"
            label="Date of birth"
            error={errors.dob}
            hint={!errors.dob ? "Ages 16–35 only" : undefined}
          >
            <input
              id="field-dob"
              name="dob"
              type="date"
              autoComplete="bday"
              required
              className={inputClass}
              value={form.dob}
              onChange={(event) => update("dob", event.target.value)}
              aria-invalid={Boolean(errors.dob)}
              aria-describedby={describedBy("field-dob", errors.dob, "Ages 16–35 only")}
            />
          </FormField>

          {Number.isFinite(age) && !outsideAgeRange ? (
            <p className="-mt-3 flex items-center gap-2 text-xs font-semibold text-success" role="status">
              <Check aria-hidden="true" className="h-4 w-4" /> Age at event: {age}
              {isMinor ? " · Guardian consent needed" : ""}
            </p>
          ) : null}

          {outsideAgeRange ? (
            <div className="rounded-xl border border-orange/50 bg-orange/10 p-4 text-sm leading-relaxed text-ink" role="alert">
              <strong>This edition is for ages {eventConfig.ageRange.min}–{eventConfig.ageRange.max}.</strong>
              <br />You’re outside this range, but we’d still love to meet you at a future edition.
            </div>
          ) : null}

          <FormField id="field-occupation" label="Occupation / interest" error={errors.occupation}>
            <select
              id="field-occupation"
              name="occupation"
              autoComplete="off"
              required
              className={inputClass}
              value={form.occupation}
              onChange={(event) => update("occupation", event.target.value)}
              aria-invalid={Boolean(errors.occupation)}
              aria-describedby={describedBy("field-occupation", errors.occupation)}
            >
              <option value="" disabled>Select the one that fits you best</option>
              {eventConfig.registration.occupations.map((occupation) => (
                <option key={occupation.value} value={occupation.value}>{occupation.label}</option>
              ))}
            </select>
          </FormField>

          <section aria-labelledby="payment-proof-title" className="space-y-4 rounded-2xl border border-ink/15 bg-paper p-5 sm:p-6">
            <div>
              <h2 id="payment-proof-title" className="text-xs font-extrabold uppercase tracking-[0.16em]">
                Payment confirmation
              </h2>
              <p id="payment-proof-status" className="mt-2 text-xs leading-relaxed text-muted">
                Transaction proof will be available after QR payment and secure review are set up.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="field-transactionId" label="Transaction ID">
                <input
                  id="field-transactionId"
                  name="transactionId"
                  type="text"
                  disabled
                  className={`${inputClass} cursor-not-allowed disabled:opacity-60`}
                  placeholder="Available soon"
                  aria-describedby="payment-proof-status"
                />
              </FormField>
              <FormField id="field-transactionScreenshot" label="Payment screenshot">
                <input
                  id="field-transactionScreenshot"
                  name="transactionScreenshot"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled
                  className={`${inputClass} cursor-not-allowed disabled:opacity-60`}
                  aria-describedby="payment-proof-status"
                />
              </FormField>
            </div>
          </section>

          {isMinor ? (
            <div className="space-y-5 rounded-2xl border border-ink/15 bg-acid/20 p-5">
              <div>
                <h2 className="font-serif text-3xl">Guardian consent</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">Because you’re under 18, a parent or guardian must complete all three fields.</p>
              </div>
              <FormField id="field-guardianName" label="Guardian name" error={errors.guardianName}>
                <input
                  id="field-guardianName"
                  name="guardianName"
                  type="text"
                  autoComplete="off"
                  required
                  maxLength={80}
                  className={inputClass}
                  value={form.guardianName}
                  onChange={(event) => update("guardianName", event.target.value)}
                  aria-invalid={Boolean(errors.guardianName)}
                  aria-describedby={describedBy("field-guardianName", errors.guardianName)}
                />
              </FormField>
              <FormField id="field-guardianPhone" label="Guardian phone" error={errors.guardianPhone}>
                <input
                  id="field-guardianPhone"
                  name="guardianPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  required
                  maxLength={24}
                  className={inputClass}
                  value={form.guardianPhone}
                  onChange={(event) => update("guardianPhone", event.target.value)}
                  aria-invalid={Boolean(errors.guardianPhone)}
                  aria-describedby={describedBy("field-guardianPhone", errors.guardianPhone)}
                />
              </FormField>
              <div>
                <label htmlFor="field-guardianConsent" className="flex min-h-12 cursor-pointer items-start gap-3 text-sm font-semibold leading-relaxed">
                  <input
                    id="field-guardianConsent"
                    name="guardianConsent"
                    type="checkbox"
                    required
                    className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
                    checked={form.guardianConsent}
                    onChange={(event) => update("guardianConsent", event.target.checked)}
                    aria-invalid={Boolean(errors.guardianConsent)}
                    aria-describedby={describedBy("field-guardianConsent", errors.guardianConsent)}
                  />
                  <span>I’m the parent/guardian and I consent to this participant attending UNFOLD.</span>
                </label>
                {errors.guardianConsent ? <p id="field-guardianConsent-error" className="mt-2 text-xs font-semibold text-error" role="alert">{errors.guardianConsent}</p> : null}
              </div>
            </div>
          ) : null}
        </fieldset>

        {formLocked ? (
          <p className="flex items-center gap-2 rounded-xl bg-ink/5 px-4 py-3 text-xs leading-relaxed text-muted" role="status">
            <LockKeyhole aria-hidden="true" className="h-4 w-4 shrink-0" />
            Details are locked while this seat is held. Retry payment below, or edit after the hold expires.
          </p>
        ) : null}

        <div className="rounded-2xl border border-ink/15 bg-paper p-5 sm:p-6" aria-labelledby="summary-title">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 id="summary-title" className="text-xs font-extrabold uppercase tracking-[0.16em]">Registration summary</h2>
            <ShieldCheck aria-hidden="true" className="h-5 w-5 text-success" />
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-5"><dt className="text-muted">Event</dt><dd className="text-right font-bold">UNFOLD · {eventConfig.edition}</dd></div>
            <div className="flex justify-between gap-5"><dt className="text-muted">Participant</dt><dd className="max-w-[60%] truncate text-right font-bold">{form.fullName || "Your name"}</dd></div>
            <div className="flex justify-between gap-5"><dt className="text-muted">Date</dt><dd className="max-w-[60%] text-right font-bold">{formatEventDate()}</dd></div>
            <div className="flex justify-between gap-5 border-t border-ink/10 pt-3"><dt className="text-muted">Fee</dt><dd className="text-right font-extrabold">{activeBooking ? money(activeBooking.amount, activeBooking.currency) : formatEventFee()}</dd></div>
          </dl>
          {activeBooking && !holdExpired ? (
            <p className="mt-5 rounded-lg bg-acid/35 px-3 py-2 text-center text-xs font-bold" role="timer">
              Seat held for {countdown(activeBooking.holdExpiresAt, now)} · Booking {activeBooking.bookingReference}
            </p>
          ) : null}
        </div>

        {notice ? (
          <div
            className={`rounded-xl border p-4 text-sm leading-relaxed ${notice.tone === "error" ? "border-error/30 bg-error/5 text-error" : "border-ink/15 bg-ink/5 text-ink"}`}
            role={notice.tone === "error" ? "alert" : "status"}
            aria-live="polite"
          >
            <p>{notice.text}</p>
            {activeBooking && ["cancelled", "failed"].includes(phase) ? (
              <button
                type="button"
                onClick={() => holdExpired ? document.querySelector<HTMLFormElement>("form")?.requestSubmit() : activeBooking && openCheckout(activeBooking)}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-bold text-bone"
              >
                <RefreshCw aria-hidden="true" className="h-4 w-4" /> Retry Payment
              </button>
            ) : null}
            {lastAttempt && ["pending", "verification-retry"].includes(phase) ? (
              <button
                type="button"
                onClick={() => void verifyAttempt(lastAttempt)}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-bold text-bone"
              >
                <RefreshCw aria-hidden="true" className="h-4 w-4" /> {phase === "pending" ? "Check Payment Status" : "Retry Verification"}
              </button>
            ) : null}
            {phase === "review" ? (
              <a href={`mailto:${theme.contact.email}?subject=${encodeURIComponent(`Payment review ${activeBooking?.bookingReference ?? ""}`)}`} className="mt-3 inline-flex min-h-11 items-center rounded-full bg-ink px-5 py-2 text-xs font-bold text-bone">Contact Support</a>
            ) : null}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy || (configPending && !activeBooking) || Boolean(soldOut)}
          className="group flex min-h-16 w-full items-center justify-center gap-3 rounded-full bg-ink px-6 py-4 text-sm font-extrabold text-bone transition-all hover:bg-orange hover:text-ink disabled:opacity-45"
        >
          {busy ? <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" /> : <LockKeyhole aria-hidden="true" className="h-4 w-4" />}
          {submitLabel}
          {!busy ? <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" /> : null}
        </button>
        <p className="text-center text-[0.65rem] leading-relaxed text-muted">
          Payment is mandatory and verified on the server. Your seat is confirmed only after successful payment.
        </p>
      </form>
    </>
  );
}
