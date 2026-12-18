import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ConfirmationView } from "@/components/registration/confirmation-view";

export const metadata: Metadata = {
  title: "Booking Confirmation",
  robots: { index: false, follow: false },
};

export default function ConfirmationPage() {
  return (
    <div className="min-h-svh bg-bone">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo />
          <Link href="/" className="text-xs font-bold text-muted hover:text-ink">UNFOLD Home ↗</Link>
        </div>
      </header>
      <main id="main-content" className="mx-auto max-w-[680px] px-5 py-10 sm:px-8 sm:py-14">
        <Suspense fallback={<div className="py-32 text-center text-sm text-muted" role="status">Loading confirmation…</div>}>
          <ConfirmationView />
        </Suspense>
      </main>
    </div>
  );
}
