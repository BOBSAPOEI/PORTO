"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Hand,
  Heart,
  Music2,
  RotateCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { GlowOrb } from "@/components/shared/GlowOrb";
import { WordReveal } from "@/components/shared/WordReveal";
import type { EmoteName, EmoteRequest } from "@/components/shared/Mascot";
import { usePrefersReducedMotion } from "@/lib/useReducedMotion";

const Scene3D = dynamic(
  () => import("@/components/shared/Scene3D").then((m) => m.Scene3D),
  { ssr: false },
);

const EMOTE_BUTTONS: { name: EmoteName; label: string; icon: LucideIcon }[] = [
  { name: "wave", label: "Sapa", icon: Hand },
  { name: "love", label: "Cinta", icon: Heart },
  { name: "jump", label: "Lompat", icon: ArrowUp },
  { name: "dance", label: "Joget", icon: Music2 },
  { name: "spin", label: "Putar", icon: RotateCw },
];

const stats = [
  { value: "Swift", label: "Spesialisasi Utama" },
  { value: "Fullstack", label: "Web & Backend" },
  { value: "Ketua", label: "Himpunan Mahasiswa ITI" },
];

function LiveClock() {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
          timeZone: "Asia/Jakarta",
        }),
      );
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <span className="tabular-nums">Indonesia · {time ?? "--:--:--"} WIB</span>
  );
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [emote, setEmote] = useState<EmoteRequest | null>(null);
  const emoteId = useRef(0);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // the copy sits low in the section on phones, so only fade it once it's actually leaving the screen
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);
  const opacity = useTransform(scrollYProgress, [0.3, 0.85], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const orbYSlow = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const orbYFast = useTransform(scrollYProgress, [0, 1], [0, 140]);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative flex min-h-svh flex-col justify-center overflow-hidden px-6 pb-10 pt-20 sm:px-10 sm:py-28"
    >
      <motion.div style={{ y: orbYSlow }}>
        <GlowOrb
          className="left-[10%] top-[10%] h-[520px] w-[520px] opacity-80"
          color="rgba(0,113,227,0.5)"
        />
      </motion.div>
      <motion.div style={{ y: orbYFast }}>
        <GlowOrb
          className="right-[5%] top-[14%] h-[560px] w-[560px] opacity-85"
          color="rgba(191,90,242,0.4)"
        />
      </motion.div>
      <motion.div style={{ y: orbYSlow }}>
        <GlowOrb
          className="bottom-[6%] left-1/2 h-[440px] w-[440px] -translate-x-1/2 opacity-60"
          color="rgba(255,105,97,0.3)"
        />
      </motion.div>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-9 sm:gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <motion.div
          style={{ scale, opacity, y }}
          className="flex flex-col items-center gap-5 text-center sm:gap-6 lg:items-start lg:text-left"
        >
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="text-[11px] uppercase tracking-[0.26em] text-[var(--muted)] sm:text-xs sm:tracking-[0.35em]"
          >
            Fullstack Developer · iOS / Swift
          </motion.p>

          <WordReveal
            delayStart={0.1}
            className="font-[family-name:var(--font-display)] text-[2.65rem] font-semibold leading-[1.04] tracking-tight text-[var(--foreground)] sm:text-6xl md:text-7xl"
            words={[
              "Muhammad ",
              "Satriadji",
              <br key="br" />,
              <span key="mukti" className="text-gradient-animate">
                Mukti
              </span>,
            ]}
          />

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl text-balance text-[15px] leading-relaxed text-[var(--muted)] sm:text-lg"
          >
            Membangun produk digital dari ujung ke ujung: web, backend, sampai
            aplikasi iOS. Di luar itu, saya juga memimpin Himpunan Mahasiswa di
            Institut Teknologi Indonesia (ITI).
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="mt-1 flex flex-row items-center gap-2 sm:mt-4 sm:gap-4"
          >
            <span className="relative inline-block">
              <span className="pulse-ring pointer-events-none absolute inset-0 rounded-full bg-[var(--accent)]" />
              <Button href="/projects" variant="solid" className="relative">
                Lihat Proyek
              </Button>
            </span>
            <Button href="/contact" variant="ghost" className="!px-5 sm:!px-7">
              Hubungi Saya →
            </Button>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative order-first mx-auto mb-12 aspect-square w-full max-w-[min(54vw,215px)] sm:mb-14 sm:max-w-[380px] lg:order-none lg:mb-0 lg:max-w-[480px]"
        >
          <Scene3D
            reducedMotion={reducedMotion}
            emote={emote}
            className="h-full w-full"
          />
          {/* emotes: the character reacts (it also reacts to a click on itself) */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
            className="absolute -bottom-10 left-1/2 flex -translate-x-1/2 items-center gap-1.5 sm:-bottom-12"
          >
            {EMOTE_BUTTONS.map(({ name, label, icon: Icon }) => (
              <button
                key={name}
                type="button"
                aria-label={`Emote: ${label}`}
                title={label}
                onClick={() => setEmote({ name, id: ++emoteId.current })}
                className="grid h-9 w-9 place-items-center rounded-full border border-black/[0.07] bg-white/80 text-[var(--foreground)] shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)] backdrop-blur transition-[transform,color,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:text-[var(--accent)] active:scale-90 sm:h-10 sm:w-10"
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
              </button>
            ))}
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto mt-12 flex w-full max-w-6xl flex-col items-center gap-6 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
      >
        <LiveClock />
        {/* phones: three even columns whose labels may wrap instead of running off the screen */}
        <div className="grid w-full grid-cols-3 gap-3 sm:flex sm:w-auto sm:gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center sm:text-left">
              <p className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[var(--foreground)] sm:text-base">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug sm:whitespace-nowrap sm:text-xs">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </motion.div>

      <Link
        href="/about"
        className="absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1 text-[var(--muted)] transition-colors hover:text-[var(--accent)] sm:flex"
      >
        <span className="text-[10px] uppercase tracking-[0.3em]">Jelajahi</span>
        <motion.span
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <ArrowDown size={18} />
        </motion.span>
      </Link>
    </section>
  );
}
