import Image from "next/image";
import Link from "next/link";
import { theme } from "@/config/theme.config";

export function Logo({
  href = "/",
  className = "",
  light = false,
  ariaLabel = "UNFOLD home",
}: {
  href?: string;
  className?: string;
  light?: boolean;
  ariaLabel?: string;
}) {
  const logo = theme.brand.logo;

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`group inline-flex items-center gap-2 font-sans text-[1.35rem] font-extrabold leading-none tracking-[-0.075em] ${
        light ? "text-bone" : "text-ink"
      } ${className}`}
    >
      {logo.imageSrc ? (
        <Image src={logo.imageSrc} alt={logo.imageAlt} width={148} height={36} priority />
      ) : (
        <span className="transition-transform duration-300 group-hover:-rotate-2">{logo.text}</span>
      )}
      <span
        aria-hidden="true"
        className={`inline-block text-[1.1em] leading-none tracking-normal transition-transform duration-500 group-hover:rotate-90 ${
          light ? "text-acid" : "text-orange-ink"
        }`}
      >
        {logo.mark}
      </span>
    </Link>
  );
}
