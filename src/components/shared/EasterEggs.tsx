"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Gamepad2 } from "lucide-react";
import { useEffect, useState } from "react";
import { fireConfetti } from "@/lib/confetti";

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

/** Site-wide secrets: the Konami code (or typing "satriadji") sets off confetti and a toast. */
export function EasterEggs() {
  const [toast, setToast] = useState(false);

  useEffect(() => {
    let pos = 0;
    let typed = "";
    let hide = 0;
    const celebrate = () => {
      fireConfetti({ y: 0.35, count: 220, spread: 1.3 });
      window.setTimeout(() => fireConfetti({ x: 0.2, y: 0.6, count: 90 }), 250);
      window.setTimeout(() => fireConfetti({ x: 0.8, y: 0.6, count: 90 }), 450);
      setToast(true);
      window.clearTimeout(hide);
      hide = window.setTimeout(() => setToast(false), 6000);
    };
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = key === KONAMI[pos] ? pos + 1 : key === KONAMI[0] ? 1 : 0;
      if (pos === KONAMI.length) {
        pos = 0;
        celebrate();
      }
      if (key.length === 1) {
        typed = (typed + key).slice(-9);
        if (typed === "satriadji") {
          typed = "";
          celebrate();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(hide);
    };
  }, []);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          role="status"
          className="fixed inset-x-0 bottom-6 z-[9998] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-full border border-black/[0.06] bg-white/90 py-2 pl-3 pr-5 text-sm shadow-[0_20px_50px_-20px_rgba(15,23,42,0.45)] backdrop-blur-xl"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[linear-gradient(135deg,#0071e3,#a64dff)] text-white">
            <Gamepad2 size={16} />
          </span>
          <span className="font-medium text-[var(--foreground)]">Kode rahasia aktif! 🎉</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
