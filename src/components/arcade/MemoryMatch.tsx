"use client";

import { motion } from "framer-motion";
import {
  Atom,
  Box,
  Code2,
  Database,
  PenTool,
  Smartphone,
  Triangle,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fireConfetti } from "@/lib/confetti";
import { useHighScore } from "@/lib/highScore";
import { cn } from "@/lib/utils";
import { Stat } from "./BugHunt";
import { GameOverlay } from "./GameOverlay";

const FACES: { label: string; icon: LucideIcon; color: string }[] = [
  { label: "React", icon: Atom, color: "#22c3ff" },
  { label: "Swift", icon: Smartphone, color: "#ff6b3d" },
  { label: "Supabase", icon: Database, color: "#16a34a" },
  { label: "Three.js", icon: Box, color: "#1d1d1f" },
  { label: "Tailwind", icon: Wind, color: "#0ea5e9" },
  { label: "Next.js", icon: Triangle, color: "#0071e3" },
  { label: "TypeScript", icon: Code2, color: "#3178c6" },
  { label: "Figma", icon: PenTool, color: "#d650ff" },
];

// face-down order before the first shuffle; never visible, and stable for server rendering
const INITIAL = FACES.flatMap((_, i) => [i, i]);

function shuffle(arr: number[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Phase = "idle" | "playing" | "over";

/** Flip two cards at a time and find every matching pair of tools in as few moves as possible. */
export function MemoryMatch() {
  const [deck, setDeck] = useState(INITIAL);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [newBest, setNewBest] = useState(false);
  const [pulse, setPulse] = useState<number | null>(null);
  const [best, submit] = useHighScore("memory-match", true);
  const startedAt = useRef(0);
  const lock = useRef(false);

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setSeconds(Math.floor((performance.now() - startedAt.current) / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [phase]);

  const start = () => {
    setDeck(shuffle(INITIAL));
    setOpen([]);
    setMatched(new Set());
    setMoves(0);
    setSeconds(0);
    setNewBest(false);
    lock.current = false;
    startedAt.current = performance.now();
    setPhase("playing");
  };

  const flip = (i: number) => {
    if (phase !== "playing" || lock.current) return;
    if (open.includes(i) || matched.has(i)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;

    const total = moves + 1;
    setMoves(total);
    const [a, b] = next;
    if (deck[a] === deck[b]) {
      const done = new Set(matched).add(a).add(b);
      setMatched(done);
      setOpen([]);
      setPulse(deck[a]);
      if (done.size === deck.length) {
        const beat = submit(total);
        setNewBest(beat);
        setPhase("over");
        fireConfetti({ count: beat ? 180 : 90 });
      }
    } else {
      lock.current = true;
      window.setTimeout(() => {
        setOpen([]);
        lock.current = false;
      }, 750);
    }
  };

  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-between gap-3 text-sm">
        <Stat label="Langkah" value={moves} />
        <Stat label="Pasangan" value={`${matched.size / 2}/${FACES.length}`} highlight={matched.size > 0} />
        <Stat label="Waktu" value={`${seconds}s`} />
        <Stat label="Terbaik" value={best ? `${best} langkah` : "–"} />
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[#f7f9ff] via-white to-[#fbf5ff] p-3 sm:p-5">
        <div className="mx-auto grid max-w-xl grid-cols-4 gap-2.5 sm:gap-3.5">
          {deck.map((face, i) => {
            const shown = open.includes(i) || matched.has(i);
            const F = FACES[face];
            const Icon = F.icon;
            return (
              <button
                key={i}
                type="button"
                onClick={() => flip(i)}
                aria-label={shown ? F.label : "Kartu tertutup"}
                className="aspect-square [perspective:800px]"
              >
                <motion.div
                  className="relative h-full w-full [transform-style:preserve-3d]"
                  animate={{
                    rotateY: shown ? 180 : 0,
                    scale: matched.has(i) && pulse === face ? [1, 1.08, 1] : 1,
                  }}
                  transition={{
                    rotateY: { type: "spring", stiffness: 300, damping: 24 },
                    scale: { duration: 0.45, ease: "easeOut" },
                  }}
                >
                  {/* back */}
                  <div className="absolute inset-0 flex items-center justify-center rounded-2xl border border-black/[0.06] bg-[linear-gradient(135deg,#0071e3,#7c4dff_60%,#d650ff)] shadow-[0_8px_20px_-10px_rgba(0,113,227,0.6)] [backface-visibility:hidden]">
                    <span className="font-mono text-lg font-semibold text-white/90 sm:text-2xl">{"</>"}</span>
                    <span className="absolute inset-1.5 rounded-xl border border-white/25" />
                  </div>
                  {/* face */}
                  <div
                    className={cn(
                      "absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl border bg-white [backface-visibility:hidden] [transform:rotateY(180deg)]",
                      matched.has(i)
                        ? "border-[var(--accent)]/40 shadow-[0_0_0_3px_rgba(0,113,227,0.12)]"
                        : "border-black/[0.08] shadow-sm",
                    )}
                  >
                    <Icon className="h-6 w-6 sm:h-9 sm:w-9" style={{ color: F.color }} strokeWidth={1.8} />
                    <span className="text-[9px] font-medium text-[var(--muted)] sm:text-xs">{F.label}</span>
                  </div>
                </motion.div>
              </button>
            );
          })}
        </div>
        {phase !== "playing" && (
          <GameOverlay
            title={phase === "over" ? `${moves} langkah` : "Memori Stack"}
            subtitle={
              phase === "over"
                ? newBest
                  ? `Rekor baru dalam ${seconds} detik!`
                  : `Selesai dalam ${seconds} detik. Rekor kamu ${best} langkah.`
                : "Buka dua kartu sekaligus dan temukan semua pasangan tools yang saya pakai. Makin sedikit langkah, makin keren."
            }
            action={phase === "over" ? "Main lagi" : "Kocok kartu"}
            onAction={start}
          />
        )}
      </div>
    </div>
  );
}
