import Image from "next/image";
import { Reveal } from "@/components/motion/reveal";
import { eventConfig } from "@/config/event.config";
import { theme } from "@/config/theme.config";

const audiences = [
  { label: "Designers", className: "bg-acid text-ink md:col-span-4 md:row-span-2 min-h-56 -rotate-2", type: "font-serif text-5xl sm:text-6xl" },
  { label: "Developers", className: "bg-ink text-bone md:col-span-4 min-h-40 rotate-1", type: "font-sans text-2xl font-extrabold tracking-[-0.05em]" },
  { label: "Marketers", className: "bg-orange text-ink md:col-span-4 min-h-40 -rotate-1", type: "font-serif text-4xl italic" },
  { label: "Students", className: "bg-lavender text-ink md:col-span-3 min-h-44 rotate-2", type: "font-sans text-3xl font-medium tracking-[-0.05em]" },
  { label: "Entrepreneurs", className: "border border-ink/25 bg-paper text-ink md:col-span-5 min-h-44 -rotate-1", type: "font-serif text-4xl sm:text-5xl" },
  { label: "Creators", className: "photo-grain relative overflow-hidden bg-ink text-bone md:col-span-4 min-h-52 rotate-1", type: "font-serif text-5xl italic", image: true },
  { label: "Curious individuals", className: "bg-bone text-ink border border-ink/25 md:col-span-5 min-h-40 -rotate-2", type: "font-sans text-2xl sm:text-3xl font-bold tracking-[-0.055em]" },
] as const;

export function WhoIsItFor() {
  return (
    <section
      id="who"
      aria-labelledby="who-title"
      className="relative overflow-hidden bg-bone px-5 py-20 sm:px-8 lg:min-h-[90svh] lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-[1600px]">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-8">
            <div className="mb-6 flex items-center gap-4 text-xs font-bold uppercase tracking-[0.18em] text-muted">
              <span>04 / 05</span>
              <span className="h-px w-12 bg-ink/30" />
              <span>Who is it for?</span>
            </div>
            <h2
              id="who-title"
              className="font-serif text-[clamp(3.6rem,7.4vw,7.4rem)] leading-[0.88] tracking-[-0.045em]"
            >
              Different Minds. <em className="text-orange-ink">One Space.</em>
            </h2>
          </Reveal>
          <Reveal className="lg:col-span-4" delay={0.1}>
            <p className="max-w-sm text-base leading-relaxed text-ink/70 lg:ml-auto">
              You never know which conversation might open a new door.
            </p>
          </Reveal>
        </div>

        <Reveal className="mt-12 lg:mt-16" delay={0.08}>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-12 md:gap-5" aria-label="Who UNFOLD is for">
            {audiences.map((audience) => (
              <li
                key={audience.label}
                className={`group relative flex items-end overflow-hidden rounded-[0.35rem] p-5 shadow-[0_8px_0_rgba(24,24,22,0.06)] transition-all duration-500 hover:z-10 hover:rotate-0 hover:scale-[1.025] sm:p-6 ${audience.className}`}
              >
                {"image" in audience && audience.image ? (
                  <>
                    <Image
                      src={theme.images.connect.src}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover opacity-55 transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 bg-ink/25" aria-hidden="true" />
                  </>
                ) : null}
                <span className={`relative z-10 leading-none ${audience.type}`}>{audience.label}</span>
                <span aria-hidden="true" className="absolute right-4 top-3 z-10 font-sans text-sm opacity-50">↗</span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="mt-16 border-t border-ink/20 pt-8 lg:mt-20" delay={0.06}>
          <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
            <div className="photo-grain relative h-32 w-24 overflow-hidden rounded-full rounded-b-none bg-line sm:h-36 sm:w-28">
              <Image
                src={eventConfig.host.photo}
                alt={eventConfig.host.photoAlt}
                fill
                sizes="112px"
                className="object-cover object-top grayscale-[20%]"
              />
            </div>
            <div className="max-w-2xl">
              <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted">Your host · Conversation guide</p>
              <h3 className="font-serif text-3xl leading-tight sm:text-4xl">{eventConfig.host.name}</h3>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-orange-ink">{eventConfig.host.role}</p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65">{eventConfig.host.bio}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
