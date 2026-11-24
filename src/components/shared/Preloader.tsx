"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, useSyncExternalStore } from "react";

const DURATION_MS = 1000;
const HOLD_MS = 150;

const noopSubscribe = () => () => {};
// set by the inline script in the layout when the intro already played in this tab session
const isRepeatVisit = () => document.documentElement.dataset.preloaded === "1";

export function Preloader() {
  // the server (and the hydration pass) always render the curtain; CSS hides it for repeat visits
  const skip = useSyncExternalStore(noopSubscribe, isRepeatVisit, () => false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (skip) return;
    const start = performance.now();
    let raf = 0;
    let hold = 0;

    const tick = (now: number) => {
      const t = Math.min((now - start) / DURATION_MS, 1);
      setProgress(Math.floor(t * 100));
      if (t < 1) raf = requestAnimationFrame(tick);
      else hold = window.setTimeout(() => setDone(true), HOLD_MS);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(hold);
    };
  }, [skip]);

  const visible = !skip && !done;

  useEffect(() => {
    document.body.style.overflow = visible ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [visible]);

  useEffect(() => {
    if (visible || !window.location.hash) return;
    const target = document.querySelector(window.location.hash);
    target?.scrollIntoView({ behavior: "instant" });
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="preloader"
          data-preloader
          exit={{ y: "-100%" }}
          transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--background)]"
        >
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--foreground)]"
          >
            Satriadji<span className="text-[var(--accent)]">.</span>
          </motion.p>
          <div className="mt-6 h-px w-40 overflow-hidden bg-[var(--border)]">
            <div
              className="h-full origin-left bg-[var(--accent)]"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
          <p className="mt-3 text-xs tabular-nums text-[var(--muted)]">
            {progress}%
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
