import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function ReserveLink({
  className = "",
  light = false,
  children = "Reserve Your Spot",
}: {
  className?: string;
  light?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Link
      href="/register"
      className={`group inline-flex min-h-12 items-center justify-center gap-5 rounded-full px-6 py-3 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 ${
        light
          ? "bg-bone text-ink hover:bg-acid"
          : "bg-ink text-bone hover:bg-orange hover:text-ink"
      } ${className}`}
    >
      {children}
      <ArrowUpRight
        aria-hidden="true"
        className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        strokeWidth={1.8}
      />
    </Link>
  );
}
