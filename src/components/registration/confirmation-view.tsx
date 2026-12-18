"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, LoaderCircle, Mail, Printer, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { theme } from "@/config/theme.config";

interface ConfirmationData {
  status: string;
  booking: {
    id: string;
    fullName: string;
    email: string;
    age: number;
    occupation: string;
    confirmedAt: string | null;
  };
  payment: { amount: string; currency: string };
  event: {
    name: string;
    edition: string;
    durationHours: number;
    date: string;
    venue: string;
    address: string;
  };
  emailStatus: "pending" | "sending" | "sent" | "failed" | "skipped";
}

export function ConfirmationView() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("booking") ?? "";
  const token = searchParams.get("token") ?? "";
  const [data, setData] = useState<ConfirmationData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ token });
      const response = await fetch(`/api/confirmation/${encodeURIComponent(bookingId)}?${query}`, { cache: "no-store" });
      const result = (await response.json().catch(() => ({}))) as ConfirmationData & { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "We couldn’t load this confirmation.");
      setData(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t load this confirmation.");
    } finally {
      setLoading(false);
    }
  }, [bookingId, token]);

  const requestError = !bookingId || !token
    ? "This confirmation link is incomplete. Contact us with your booking reference."
    : error;

  useEffect(() => {
    if (!bookingId || !token) return;
    const timeout = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timeout);
  }, [bookingId, token, load]);

  if (loading && !requestError) {
    return (
      <div className="flex min-h-[60svh] flex-col items-center justify-center text-center" role="status">
        <LoaderCircle aria-hidden="true" className="h-8 w-8 animate-spin text-orange-ink" />
        <p className="mt-4 text-sm font-semibold text-muted">Finding your UNFOLD confirmation…</p>
      </div>
    );
  }

  if (requestError || !data) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-ink">Confirmation unavailable</p>
        <h1 className="mt-4 font-serif text-5xl leading-none">Let’s find your spot.</h1>
        <p className="mt-5 text-sm leading-relaxed text-muted">{requestError || "We couldn’t load this confirmation."}</p>
        <a href={`mailto:${theme.contact.email}`} className="mt-7 inline-flex min-h-12 items-center rounded-full bg-ink px-6 py-3 text-sm font-bold text-bone">Contact Support <ArrowUpRight aria-hidden="true" className="ml-3 h-4 w-4" /></a>
        <div><Link href="/" className="mt-6 inline-flex min-h-11 items-center text-xs font-bold text-muted underline underline-offset-4">Back to UNFOLD</Link></div>
      </div>
    );
  }

  if (data.status !== "confirmed") {
    const review = data.status === "payment_review";
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-ink">{review ? "Payment review" : "Verification in progress"}</p>
        <h1 className="mt-4 font-serif text-5xl leading-none">{review ? "We’re on it." : "Almost there."}</h1>
        <p className="mt-5 text-sm leading-relaxed text-muted">
          {review
            ? "Your payment needs manual reconciliation. Please don’t pay again; our team will contact you using your registration email."
            : "Your booking is not confirmed yet. Check again shortly; if you completed payment, don’t submit another one."}
        </p>
        <p className="mt-5 rounded-xl bg-paper p-4 text-sm font-bold">Booking ID · {data.booking.id}</p>
        {!review ? <button onClick={() => void load()} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-bone"><RefreshCw aria-hidden="true" className="h-4 w-4" /> Check Status</button> : null}
      </div>
    );
  }

  const emailMessage = {
    sent: `Confirmation email sent to ${data.booking.email}.`,
    sending: `Confirmation email is being sent to ${data.booking.email}.`,
    pending: `Confirmation email is queued for ${data.booking.email}.`,
    failed: "Your booking is confirmed, but email delivery is delayed. Save your booking ID.",
    skipped: "Save your booking ID for check-in.",
  }[data.emailStatus];

  return (
    <div className="pb-8">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-acid">
          <Check aria-hidden="true" className="h-8 w-8" strokeWidth={2.5} />
        </div>
        <p className="mt-6 text-[0.65rem] font-extrabold uppercase tracking-[0.2em] text-success">Payment verified · Spot confirmed</p>
        <h1 className="mt-3 font-serif text-7xl leading-[0.85] tracking-[-0.05em] sm:text-8xl">You&apos;re in, {data.booking.fullName.split(" ")[0]}.</h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted">Something interesting starts here. We can&apos;t wait to meet you.</p>
      </div>

      <div className="mt-10 rounded-2xl border border-ink/15 bg-paper p-6 sm:p-8">
        <div className="border-b border-dashed border-ink/25 pb-6 text-center">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.17em] text-muted">Booking ID</p>
          <p className="mt-2 font-mono text-xl font-bold tracking-[0.08em] sm:text-2xl">{data.booking.id}</p>
        </div>
        <dl className="mt-6 space-y-4 text-sm">
          <div className="flex justify-between gap-6"><dt className="text-muted">Experience</dt><dd className="text-right font-bold">UNFOLD · {data.event.edition}</dd></div>
          <div className="flex justify-between gap-6"><dt className="text-muted">Participant</dt><dd className="text-right font-bold">{data.booking.fullName}</dd></div>
          <div className="flex justify-between gap-6"><dt className="text-muted">Date</dt><dd className="max-w-[60%] text-right font-bold">{data.event.date}</dd></div>
          <div className="flex justify-between gap-6"><dt className="text-muted">Venue</dt><dd className="max-w-[60%] text-right font-bold">{data.event.venue}</dd></div>
          <div className="flex justify-between gap-6"><dt className="text-muted">Duration</dt><dd className="text-right font-bold">{data.event.durationHours} Hours</dd></div>
          <div className="flex justify-between gap-6 border-t border-ink/10 pt-4"><dt className="text-muted">Fee paid</dt><dd className="text-right font-extrabold">{data.payment.amount}</dd></div>
        </dl>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl bg-acid/25 p-4 text-xs leading-relaxed">
        <Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <p role="status">{emailMessage}</p>
      </div>

      <div className="mt-10">
        <h2 className="font-serif text-3xl">Next steps</h2>
        <ol className="mt-5 space-y-4">
          {["Save this booking ID for check-in.", "Watch your inbox for final event updates.", "Bring a photo ID; guardians of minors should keep this confirmation."].map((step, index) => (
            <li key={step} className="flex items-start gap-4 border-b border-ink/10 pb-4 text-sm leading-relaxed">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-ink/20 font-serif text-lg italic">0{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={() => window.print()} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 py-3 text-xs font-bold text-bone"><Printer aria-hidden="true" className="h-4 w-4" /> Save / Print</button>
        <Link href="/" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-ink/25 px-5 py-3 text-xs font-bold"><ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to UNFOLD</Link>
      </div>
    </div>
  );
}
