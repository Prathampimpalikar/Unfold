"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";

export function MobileReserve() {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nearFooter = latest + window.innerHeight > document.documentElement.scrollHeight - 240;
    setVisible(latest > window.innerHeight * 0.72 && !nearFooter);
  });

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className="fixed inset-x-3 bottom-3 z-50 md:hidden"
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 80 }}
          transition={{ duration: 0.25 }}
        >
          <Link
            href="/register"
            className="flex min-h-14 items-center justify-between rounded-full bg-acid px-6 py-4 text-sm font-extrabold text-ink shadow-[0_12px_40px_rgba(0,0,0,0.25)]"
          >
            Reserve Your Spot
            <ArrowUpRight aria-hidden="true" className="h-5 w-5" />
          </Link>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
