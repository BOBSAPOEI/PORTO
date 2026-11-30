"use client";

import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "framer-motion";
import { Bug, Layers, LayoutGrid, Trophy } from "lucide-react";
import { useState } from "react";
import { GlowOrb } from "@/components/shared/GlowOrb";
import { PageNav } from "@/components/shared/PageNav";
import { useHighScore } from "@/lib/highScore";
import { cn } from "@/lib/utils";
import { BugHunt } from "./BugHunt";
import { MemoryMatch } from "./MemoryMatch";
import { StackTower } from "./StackTower";

const EASE = [0.16, 1, 0.3, 1] as const;

const GAMES = [
  { id: "bug", label: "Bug Hunt", tag: "Refleks", icon: Bug, Game: BugHunt },
  { id: "stack", label: "Stack Tower", tag: "Timing", icon: Layers, Game: StackTower },
  { id: "memory", label: "Memori Stack", tag: "Ingatan", icon: LayoutGrid, Game: MemoryMatch },
] as const;

const HEADLINE = [
  { words: ["Istirahat", "dulu,"], accent: false, start: 0 },
  { words: ["main", "sebentar."], accent: true, start: 2 },
];

// a few pixel sprites drifting behind the header
const SPRITES = [
  { x: "8%", y: "22%", s: 18, d: 0, c: "#0071e3" },
  { x: "88%", y: "18%", s: 14, d: 1.2, c: "#d650ff" },
  { x: "78%", y: "62%", s: 22, d: 0.6, c: "#22c3ff" },
  { x: "14%", y: "70%", s: 12, d: 1.8, c: "#ff4f9a" },
  { x: "52%", y: "10%", s: 10, d: 2.4, c: "#7c4dff" },
];

export function Arcade() {
  const [active, setActive] = useState<(typeof GAMES)[number]["id"]>("bug");
  const [bug] = useHighScore("bug-hunt");
  const [stack] = useHighScore("stack-tower");
  const [memory] = useHighScore("memory-match", true);
  const bests: Record<string, string> = {
    bug: bug ? `${bug} poin` : "belum main",
    stack: stack ? `${stack} lantai` : "belum main",
    memory: memory ? `${memory} langkah` : "belum main",
  };
  const game = GAMES.find((g) => g.id === active)!;

  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden px-5 pb-20 pt-32 sm:px-10 sm:pt-40">
        <GlowOrb className="pointer-events-none absolute -left-40 top-10 h-[34rem] w-[34rem]" />
        <GlowOrb
          className="pointer-events-none absolute -right-40 top-64 h-[30rem] w-[30rem]"
          color="rgba(214,80,255,0.22)"
        />
        {SPRITES.map((p, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute hidden rounded-[4px] sm:block"
            style={{ left: p.x, top: p.y, width: p.s, height: p.s, background: p.c, opacity: 0.18 }}
            animate={{ y: [0, -16, 0], rotate: [0, 90, 180] }}
            transition={{ duration: 6, repeat: Infinity, delay: p.d, ease: "easeInOut" }}
          />
        ))}

        <div className="relative z-10 mx-auto max-w-5xl">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-[var(--muted)] backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
            </span>
            Arcade
          </motion.p>
          <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--foreground)] sm:text-6xl lg:text-7xl">
            {HEADLINE.map((line) => (
              <span key={line.start} className="block">
                {line.words.map((w, i) => (
                  <motion.span
                    key={w}
                    initial={{ opacity: 0, y: "0.5em", filter: "blur(8px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{ duration: 0.8, delay: 0.08 * (line.start + i), ease: EASE }}
                    className={cn(
                      "mr-[0.25em] inline-block",
                      line.accent &&
                        "bg-[linear-gradient(90deg,#0071e3,#7c4dff,#d650ff)] bg-clip-text text-transparent",
                    )}
                  >
                    {w}
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
            className="mt-5 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg"
          >
            Tiga mini-game yang saya buat sendiri dengan Canvas dan React. Rekor kamu tersimpan di
            browser ini, jadi kalahkan dirimu sendiri.
          </motion.p>

          <LayoutGroup>
            <div className="mt-10 grid grid-cols-3 gap-2 sm:gap-3" role="tablist" aria-label="Pilih game">
              {GAMES.map((g, i) => {
                const Icon = g.icon;
                const on = g.id === active;
                return (
                  <motion.button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(g.id)}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.45 + i * 0.08, ease: EASE }}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.97 }}
                    className={cn(
                      "relative overflow-hidden rounded-2xl border p-3 text-left transition-colors sm:p-4",
                      on ? "border-transparent text-white" : "border-[var(--border)] bg-white/70 backdrop-blur",
                    )}
                  >
                    {on && (
                      <motion.span
                        layoutId="arcade-tab"
                        className="absolute inset-0 bg-[linear-gradient(135deg,#0071e3,#5b5bff_55%,#a64dff)]"
                        transition={{ type: "spring", stiffness: 320, damping: 30 }}
                      />
                    )}
                    <span className="relative flex items-center gap-2">
                      <Icon size={18} className={on ? "text-white" : "text-[var(--accent)]"} />
                      <span className="text-sm font-semibold sm:text-base">{g.label}</span>
                    </span>
                    <span
                      className={cn(
                        "relative mt-1 hidden items-center gap-1 text-xs sm:flex",
                        on ? "text-white/80" : "text-[var(--muted)]",
                      )}
                    >
                      {g.tag} · <Trophy size={11} /> {bests[g.id]}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
            className="mt-4 rounded-[28px] border border-[var(--border)] bg-white/80 p-3 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.35)] backdrop-blur-xl sm:p-5"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={game.id}
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.99 }}
                transition={{ duration: 0.35, ease: EASE }}
              >
                <game.Game />
              </motion.div>
            </AnimatePresence>
          </motion.div>

          <p className="mt-6 hidden text-center text-xs text-[var(--muted)] sm:block">
            Psst… ada kode rahasia di seluruh situs ini:{" "}
            <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono">
              ↑ ↑ ↓ ↓ ← → ← → B A
            </kbd>
          </p>

          <PageNav href="/contact" label="Kontak" />
        </div>
      </section>
    </MotionConfig>
  );
}
