"use client";

import { motion } from "framer-motion";
import { Play } from "lucide-react";

/** The start / game-over card laid over a game board. */
export function GameOverlay({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 flex items-center justify-center bg-white/55 p-5 backdrop-blur-[3px]"
    >
      <motion.div
        initial={{ y: 14, scale: 0.96, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="max-w-sm rounded-3xl border border-black/[0.06] bg-white/90 px-5 py-4 sm:px-6 sm:py-6 text-center shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)]"
      >
        <h3 className="text-xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
          {title}
        </h3>
        <p className="mt-1.5 text-[13px] leading-snug sm:mt-2 sm:text-sm sm:leading-relaxed text-[var(--muted)]">{subtitle}</p>
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 sm:mt-5 sm:px-6 sm:py-3 text-sm font-medium text-white shadow-[0_10px_24px_-10px_rgba(0,113,227,0.8)] transition-transform hover:scale-[1.04] active:scale-95"
        >
          <Play size={15} fill="currentColor" />
          {action}
        </button>
      </motion.div>
    </motion.div>
  );
}
