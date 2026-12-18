"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { theme } from "@/config/theme.config";

const stages = [
  {
    number: "01",
    hour: "Hour 1",
    category: "Discover",
    title: "Discover Yourself",
    line: "Pause, get curious, and notice what matters to you.",
    image: theme.images.discover,
    surface: "bg-[#f5f0df]",
  },
  {
    number: "02",
    hour: "Hour 2",
    category: "Explore",
    title: "Explore What You Can Do",
    line: "Make, question, and try something new without a script.",
    image: theme.images.explore,
    surface: "bg-[#f7ede8]",
  },
  {
    number: "03",
    hour: "Hour 3",
    category: "Connect",
    title: "Find Your People",
    line: "Turn good conversations into genuine connections.",
    image: theme.images.connect,
    surface: "bg-[#f1eff8]",
  },
] as const;

export function Experience() {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.2 });
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userAllowedMotion, setUserAllowedMotion] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const stage = stages[activeIndex];

  useEffect(() => {
    if ((reduceMotion !== false && !userAllowedMotion) || isPaused || isHovered || isFocused || !isInView) return;

    const timer = window.setTimeout(
      () => setActiveIndex((index) => (index + 1) % stages.length),
      6500,
    );

    return () => window.clearTimeout(timer);
  }, [activeIndex, isFocused, isHovered, isInView, isPaused, reduceMotion, userAllowedMotion]);

  const selectStage = (index: number) => {
    setActiveIndex((index + stages.length) % stages.length);
  };

  return (
    <section
      ref={sectionRef}
      id="experience"
      aria-labelledby="experience-title"
      aria-roledescription="carousel"
      aria-label="The UNFOLD experience"
      className="relative overflow-hidden bg-[#f7f5f0] py-20 text-[#211b2c] sm:py-24"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-9 flex flex-col justify-between gap-6 sm:mb-12 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 flex items-center gap-4 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-[#211b2c]/55">
              <span>03 / 05</span>
              <span className="h-px w-10 bg-[#211b2c]/25" />
              <span>The Experience</span>
            </div>
            <h2
              id="experience-title"
              className="editorial-balance max-w-4xl font-serif text-[clamp(2.6rem,5.2vw,5.3rem)] leading-[0.95] tracking-[-0.04em]"
            >
              Three Hours. <em className="font-normal text-[#7651b5]">Three Experiences.</em>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#211b2c]/65 sm:text-base">
            A guided journey through self-discovery, hands-on exploration, and meaningful connection.
          </p>
        </div>

        <div
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsFocused(false);
            }
          }}
        >
          <div className="overflow-hidden rounded-[1.5rem] border border-[#211b2c]/10 bg-white shadow-[0_24px_70px_rgba(54,36,64,0.12)] sm:rounded-[2rem]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.article
                key={stage.number}
                aria-label={`${stage.hour}: ${stage.title}`}
                aria-roledescription="slide"
                initial={reduceMotion ? false : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
                transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="grid min-h-[570px] grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]"
              >
                <div className="relative min-h-[280px] sm:min-h-[380px] lg:min-h-[500px]">
                  <Image
                    src={stage.image.src}
                    alt={stage.image.alt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#17141d]/45 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <span className="absolute left-5 top-5 rounded-full bg-white/90 px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#211b2c] shadow-sm backdrop-blur sm:left-7 sm:top-7">
                    {stage.hour} · {stage.category}
                  </span>
                </div>

                <div className={`flex min-h-[320px] flex-col justify-between p-7 sm:p-10 lg:p-12 ${stage.surface}`}>
                  <div className="flex items-start justify-between">
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-[#211b2c]/55">
                      A three-part experience
                    </p>
                    <span
                      aria-hidden="true"
                      className="font-serif text-6xl italic leading-none text-[#7651b5]/30 sm:text-7xl"
                    >
                      {stage.number}
                    </span>
                  </div>

                  <div className="py-8">
                    <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#7651b5]">
                      {stage.hour} · {stage.category}
                    </p>
                    <h3 className="max-w-lg font-serif text-4xl leading-[0.98] tracking-[-0.035em] sm:text-5xl lg:text-[clamp(2.8rem,4vw,4.4rem)]">
                      {stage.title}
                    </h3>
                    <p className="mt-5 max-w-md text-sm leading-relaxed text-[#211b2c]/70 sm:text-base">
                      {stage.line}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#211b2c]/15 pt-5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#211b2c]/50">
                    <span>UNFOLD · Volume 01</span>
                    <span>{stage.number} / 03</span>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#211b2c]/55">
              {stage.hour} of {stages.length} · Auto-advances every 6.5 seconds
            </p>

            <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Experience carousel controls">
              <button
                type="button"
                onClick={() => selectStage(activeIndex - 1)}
                aria-label="Show previous experience"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#211b2c]/15 bg-white transition-colors hover:bg-[#f1eff8] focus-visible:outline-offset-2"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              </button>

              {stages.map((item, index) => (
                <button
                  key={item.number}
                  type="button"
                  onClick={() => selectStage(index)}
                  aria-label={`Show ${item.hour}: ${item.title}`}
                  aria-pressed={index === activeIndex}
                  className={`h-2.5 rounded-full transition-all ${
                    index === activeIndex ? "w-8 bg-[#7651b5]" : "w-2.5 bg-[#211b2c]/20 hover:bg-[#7651b5]/60"
                  }`}
                />
              ))}

              <button
                type="button"
                onClick={() => selectStage(activeIndex + 1)}
                aria-label="Show next experience"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#211b2c]/15 bg-white transition-colors hover:bg-[#f1eff8] focus-visible:outline-offset-2"
              >
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isPaused && reduceMotion) setUserAllowedMotion(true);
                  setIsPaused((paused) => !paused);
                }}
                aria-label={isPaused ? "Start automatic slide changes" : "Pause automatic slide changes"}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#211b2c]/15 bg-white px-4 text-xs font-semibold transition-colors hover:bg-[#f1eff8]"
              >
                {isPaused ? (
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                <span>{isPaused ? "Play" : "Pause"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
