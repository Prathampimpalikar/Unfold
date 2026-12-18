import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-svh flex-col bg-bone px-6 py-8">
      <Logo />
      <div className="m-auto max-w-xl py-20 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-ink">404 · Wrong turn</p>
        <h1 className="mt-5 font-serif text-6xl leading-none tracking-[-0.04em] sm:text-8xl">Let&apos;s unfold somewhere else.</h1>
        <Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-ink px-6 py-3 text-sm font-bold text-bone">
          Back to UNFOLD <span aria-hidden="true" className="ml-4">↗</span>
        </Link>
      </div>
    </main>
  );
}
