import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { RegistrationFlow } from "@/components/registration/registration-flow";

export const metadata: Metadata = {
  title: "Reserve Your Spot",
  description: "Register for UNFOLD and secure your place with Razorpay.",
  alternates: { canonical: "/register" },
};

export default function RegisterPage() {
  return (
    <div className="min-h-svh bg-bone">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo />
          <div className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.13em] text-muted">
            <LockKeyhole aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Secure checkout · Razorpay</span>
            <span className="sm:hidden">Secure</span>
          </div>
        </div>
      </header>
      <main id="main-content" className="mx-auto max-w-[680px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <Link href="/" className="mb-10 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-muted transition-colors hover:text-ink">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to UNFOLD
        </Link>
        <RegistrationFlow />
      </main>
    </div>
  );
}
