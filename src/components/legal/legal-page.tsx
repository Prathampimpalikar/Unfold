import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh bg-bone">
      <header className="border-b border-ink/10 px-5 py-5 sm:px-8">
        <div className="mx-auto max-w-3xl"><Logo /></div>
      </header>
      <main id="main-content" className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-muted hover:text-ink"><ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to UNFOLD</Link>
        <h1 className="mt-10 font-serif text-6xl leading-none tracking-[-0.04em] sm:text-7xl">{title}</h1>
        <p className="mt-5 text-base leading-relaxed text-muted">{intro}</p>
        <div className="mt-12 space-y-10 text-sm leading-[1.8] text-ink/75">{children}</div>
      </main>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`legal-${title.replace(/\s/g, "-").toLowerCase()}`}>
      <h2 id={`legal-${title.replace(/\s/g, "-").toLowerCase()}`} className="mb-3 font-serif text-3xl text-ink">{title}</h2>
      {children}
    </section>
  );
}
