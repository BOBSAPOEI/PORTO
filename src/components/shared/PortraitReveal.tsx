"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const CYCLE_MS = 5000;
const WIPE_S = 1;

const frames = [
  {
    key: "portrait",
    src: "/images/profile-portrait.jpg",
    alt: "Muhammad Satriadji Mukti",
    caption: "Muhammad Satriadji Mukti",
  },
  {
    key: "napoleon",
    src: "/images/napoleon.jpg",
    alt: "Napoleon Bonaparte, lukisan Jacques-Louis David",
    caption: "Napoleon Bonaparte — Jacques-Louis David",
  },
];

export function PortraitReveal() {
  const [index, setIndex] = useState(0);
  // false while the incoming picture is still wiping in over the outgoing one
  const [covered, setCovered] = useState(true);
  const paused = useRef(false);

  useEffect(() => {
    let settle: number | undefined;
    const id = window.setInterval(() => {
      if (paused.current || document.hidden) return;
      setCovered(false);
      setIndex((i) => (i + 1) % frames.length);
      // the picture underneath hides once the wipe has covered it (timed, so a missed
      // animation callback can never leave both pictures showing)
      window.clearTimeout(settle);
      settle = window.setTimeout(() => setCovered(true), WIPE_S * 1000 + 50);
    }, CYCLE_MS);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(settle);
    };
  }, []);


  return (
    <div
      className="relative mx-auto w-full max-w-[200px] select-none sm:max-w-[260px]"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
    >
      <div className="relative rounded-sm border border-[var(--border)] bg-[var(--surface)] p-3 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)] sm:p-4">
        <div className="relative aspect-[3/4] overflow-hidden rounded-[1px] bg-[var(--background)] ring-1 ring-black/5">
          {/* both pictures stay mounted (and loaded): the incoming one wipes in on top of the
              outgoing one, so there is never an empty frame between them */}
          {frames.map((frame, i) => {
            const active = i === index;
            return (
              <motion.img
                key={frame.key}
                src={frame.src}
                alt={active ? frame.alt : ""}
                aria-hidden={!active}
                loading="eager"
                decoding="async"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ zIndex: active ? 2 : 1 }}
                initial={false}
                // the active picture wipes in from its hidden state; the one underneath stays whole
                // until it's fully covered, then hides so it is ready to wipe in again next time
                animate={{
                  clipPath:
                    active || !covered ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)",
                }}
                transition={{
                  duration: active ? WIPE_S : 0,
                  ease: [0.65, 0, 0.35, 1],
                }}
              />
            );
          })}
        </div>
        <span className="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-[var(--accent)]" />
        <span className="pointer-events-none absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-[var(--accent)]" />
        <span className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-[var(--accent)]" />
        <span className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-[var(--accent)]" />
      </div>
      {/* every caption sits in the same grid cell, so the block keeps the height of the longest
          one and the swap is a crossfade: no moment without text, no jump in size */}
      <div className="-mx-10 mt-3 grid text-center text-[10px] uppercase tracking-[0.2em] text-[var(--muted)] sm:mx-0 sm:text-[11px] sm:tracking-[0.25em]">
        {frames.map((frame, i) => (
          <motion.p
            key={frame.key}
            aria-hidden={i !== index}
            initial={false}
            animate={{ opacity: i === index ? 1 : 0 }}
            // same timing and linear easing in both directions, so the two opacities always add up
            // to 1 and the text never dips out
            transition={{ duration: 0.5, delay: 0.3, ease: "linear" }}
            className="col-start-1 row-start-1 text-balance"
          >
            {frame.caption}
          </motion.p>
        ))}
      </div>
    </div>
  );
}
