"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, Clock3, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { eventConfig } from "@/config/event.config";
import { theme } from "@/config/theme.config";

const floatingPhotoPositions = [
  "left-[3%] top-[20%] w-40 rotate-[-6deg] xl:w-44 2xl:w-52",
  "left-[9%] bottom-[9%] w-36 rotate-[5deg] xl:w-40 2xl:w-48",
  "right-[3%] top-[18%] w-40 rotate-[5deg] xl:w-44 2xl:w-52",
  "right-[9%] bottom-[8%] w-36 rotate-[-5deg] xl:w-40 2xl:w-48",
  "left-[4%] top-[52%] w-16 rotate-[3deg]",
  "right-[4%] top-[52%] w-16 rotate-[-3deg]",
] as const;

export function Hero() {
  const reduceMotion = useReducedMotion();
  const moments = theme.images.heroMoments;
  const [activeMobilePhotoIndex, setActiveMobilePhotoIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion || moments.length < 2) return;

    const interval = window.setInterval(() => {
      setActiveMobilePhotoIndex((current) => (current + 1) % moments.length);
    }, 5200);

    return () => window.clearInterval(interval);
  }, [moments.length, reduceMotion]);

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate min-h-[100svh] overflow-hidden bg-[#101014] text-bone"
    >
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_35%,rgba(106,45,138,.25),transparent_40%),radial-gradient(ellipse_at_82%_20%,rgba(222,66,120,.18),transparent_38%),radial-gradient(ellipse_at_50%_100%,rgba(224,116,54,.12),transparent_44%)]"
        aria-hidden="true"
      />

      {moments.map((moment, index) => {
        const rotation = index % 2 === 0 ? -4 : 4;

        return (
          <motion.figure
            key={moment.src}
            aria-hidden="true"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 18 }}
            animate={
              reduceMotion
                ? { opacity: 1, scale: 1 }
                : { opacity: 1, scale: 1, y: [0, -10, 0], rotate: [rotation, rotation + 1, rotation] }
            }
            transition={{
              opacity: { duration: 0.7, delay: index * 0.12 },
              scale: { duration: 0.7, delay: index * 0.12 },
              y: reduceMotion
                ? { duration: 0.7, delay: index * 0.12 }
                : { duration: 5.2 + index * 0.35, delay: index * 0.18, repeat: Infinity, ease: "easeInOut" },
              rotate: reduceMotion
                ? { duration: 0.7, delay: index * 0.12 }
                : { duration: 7 + index * 0.4, delay: index * 0.15, repeat: Infinity, ease: "easeInOut" },
            }}
            className={`pointer-events-none absolute z-0 hidden aspect-[3/4] overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-1.5 shadow-[0_24px_70px_rgba(0,0,0,0.5)] backdrop-blur-sm xl:block ${floatingPhotoPositions[index]}`}
          >
            <div className="relative h-full w-full overflow-hidden rounded-[0.8rem]">
              <Image
                src={moment.src}
                alt=""
                fill
                sizes="(min-width: 1536px) 208px, 176px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101014]/30 to-transparent" />
            </div>
          </motion.figure>
        );
      })}

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1050px] flex-col items-center justify-center px-5 pb-12 pt-28 text-center sm:px-8 sm:pt-32">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12 }}
          className="w-full"
        >
          <p className="mb-6 text-[0.65rem] font-bold uppercase tracking-[0.24em] text-lavender sm:text-xs">
            UNFOLD · AN UNFORGETTABLE EXPERIENCE
          </p>
          <h1
            id="hero-title"
            className="editorial-balance mx-auto max-w-[300px] space-y-2 font-sans text-[clamp(1.7rem,7.5vw,7.2rem)] font-extrabold leading-[1.08] tracking-[-0.055em] sm:max-w-[950px] sm:space-y-4 sm:text-[clamp(3rem,7.5vw,7.2rem)]"
          >
            <span className="block">Your next big thing</span>
            <span className="block">Might start with a</span>
            <span className="block bg-gradient-to-r from-[#d997ff] via-[#f07b81] to-[#f6b35a] bg-clip-text text-transparent">
              Conversation.
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-[300px] text-sm leading-relaxed text-bone/65 sm:max-w-[570px] sm:text-base">
            Discover your quirks, explore your possibilities, throw around ideas and connect with people outside your everyday bubble.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-bone/80 sm:text-sm">
              <Clock3 aria-hidden="true" className="h-4 w-4 text-lavender" />
              {eventConfig.durationHours} hours
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-bone/80 sm:text-sm">
              <UsersRound aria-hidden="true" className="h-4 w-4 text-lavender" />
              Ages {eventConfig.ageRange.min}–{eventConfig.ageRange.max}
            </span>
          </div>

          <Link
            href="#details"
            className="group mt-8 inline-flex min-h-12 items-center gap-3 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-bone transition-colors hover:border-white/50 hover:bg-white/10"
          >
            Explore event details
            <ArrowDown aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-y-1" />
          </Link>

          <div className="mt-8 text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-bone/40">
            01 / 02
          </div>
        </motion.div>

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="UNFOLD event photos"
          className="relative z-10 mt-10 w-full max-w-[620px] md:hidden"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-1 shadow-[0_24px_70px_rgba(0,0,0,0.35)]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={moments[activeMobilePhotoIndex].src}
                initial={reduceMotion ? false : { opacity: 0, x: 36 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -36 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.85, ease: "easeInOut" }}
                className="absolute inset-1 overflow-hidden rounded-[0.8rem]"
              >
                <Image
                  src={moments[activeMobilePhotoIndex].src}
                  alt={moments[activeMobilePhotoIndex].alt}
                  fill
                  loading={activeMobilePhotoIndex === 0 ? "eager" : "lazy"}
                  sizes="(max-width: 640px) 90vw, 600px"
                  className="object-cover"
                />
              </motion.figure>
            </AnimatePresence>
          </div>
        </div>

        <div className="relative z-10 mt-10 hidden w-full max-w-[620px] grid-cols-2 gap-3 md:grid xl:hidden">
          {moments.map((moment, index) => (
            <figure
              key={moment.src}
              className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/15 bg-white/10 p-1"
            >
              <Image
                src={moment.src}
                alt={moment.alt}
                fill
                loading={index === 0 ? "eager" : "lazy"}
                sizes="(max-width: 640px) 45vw, 280px"
                className="rounded-[0.65rem] object-cover"
              />
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
