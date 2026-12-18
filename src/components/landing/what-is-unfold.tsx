import { Reveal } from "@/components/motion/reveal";

export function WhatIsUnfold() {
  return (
    <section
      id="what-is-unfold"
      aria-labelledby="what-title"
      className="relative flex min-h-[75svh] items-center overflow-hidden bg-bone px-5 py-20 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto grid w-full max-w-[1600px] gap-12 lg:grid-cols-12 lg:items-end lg:gap-8">
        <Reveal className="lg:col-span-8">
          <div className="mb-7 flex items-center gap-4 text-xs font-bold uppercase tracking-[0.18em] text-muted">
            <span>02 / 05</span>
            <span className="h-px w-12 bg-ink/30" />
            <span>What is UNFOLD?</span>
          </div>
          <h2
            id="what-title"
            className="editorial-balance font-serif text-[clamp(3.5rem,7.6vw,7.6rem)] leading-[0.88] tracking-[-0.045em]"
          >
            Not Another
            <br />
            <span className="relative inline-block">
              Networking Event.
              <span aria-hidden="true" className="absolute -right-[0.7em] -top-[0.15em] font-sans text-[0.35em] text-orange-ink">✳</span>
            </span>
          </h2>
        </Reveal>

        <Reveal className="lg:col-span-4 lg:pb-2" delay={0.12}>
          <p className="max-w-md text-base leading-[1.75] text-ink/75 sm:text-lg">
            UNFOLD is a three-hour experience combining self-discovery, guided exploration, meaningful conversations and networking. Come as you are, follow your curiosity, and stay for the coffee.
          </p>
          <div className="mt-8 flex items-center justify-between border-t border-ink/20 pt-4 text-[0.65rem] font-bold uppercase tracking-[0.18em]">
            <span>Less small talk</span>
            <span aria-hidden="true" className="text-base text-orange-ink">↗</span>
            <span>More real talk</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
