"use client";

import { motion, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import { useState } from "react";

// A single-stroke "S", drawn like a pen line from its top-right tail to its bottom-left tail.
const S_PATH =
  "M26 14.2C24.8 12.2 22.6 11 20 11C16.6 11 14.2 12.9 14.2 15.6C14.2 18.6 17 19.6 20 20.3C23.1 21 25.8 22 25.8 25C25.8 27.6 23.3 29.2 20.1 29.2C17.2 29.2 15 28 13.8 26";

/**
 * Hand-drawn monogram. The S writes itself on load and again on hover; the ring around it fills
 * with the page's scroll progress.
 */
export function Monogram({ progress }: { progress: MotionValue<number> }) {
  const [stroke, setStroke] = useState(0);
  // a zero-length round-capped stroke still paints a dot, so the ring only shows once there's progress
  const ringOpacity = useTransform(progress, [0, 0.01], [0, 1]);

  return (
    <span
      onPointerEnter={(e) =>
        e.pointerType === "mouse" && setStroke((n) => n + 1)
      }
      className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[var(--foreground)] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.22)]"
    >
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="18.75"
          fill="none"
          stroke="rgba(0,0,0,0.07)"
          strokeWidth="1.5"
        />
        <motion.circle
          cx="20"
          cy="20"
          r="18.75"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          style={{ pathLength: progress, opacity: ringOpacity }}
        />
      </svg>
      <svg
        viewBox="0 0 40 40"
        className="relative h-full w-full"
        aria-hidden="true"
      >
        <motion.path
          key={stroke}
          d={S_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: stroke === 0 ? 1.2 : 0.8,
            delay: stroke === 0 ? 0.4 : 0,
            ease: [0.65, 0, 0.35, 1],
          }}
        />
      </svg>
    </span>
  );
}
