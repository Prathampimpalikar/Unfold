import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-40 text-bone">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-6 sm:px-8 lg:px-12 lg:py-8">
        <Logo light />
        <Link
          href="/register"
          className="rounded-full border border-bone/40 px-4 py-2.5 text-xs font-bold transition-colors hover:border-acid hover:bg-acid hover:text-ink sm:px-5"
        >
          Reserve your spot <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  );
}
