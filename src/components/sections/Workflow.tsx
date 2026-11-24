"use client";

import { motion, useInView } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Database,
  Globe,
  MessageSquareText,
  Play,
  RotateCcw,
  ScanLine,
  Smartphone,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ run timeline (s) */

type Span = readonly [number, number];

const STAGGER = 0.09;
const T = {
  trigger: [0, 0.3] as Span,
  e1: [0.3, 0.8] as Span,
  agent: [0.8, 1.25] as Span,
  fanOut: [1.25, 1.75] as Span, // + i * STAGGER
  branch: [1.75, 2.15] as Span, // + i * STAGGER
  fanIn: [2.2, 2.7] as Span, // + i * STAGGER
  output: [2.88, 3.1] as Span,
};
const END = 3.1;

type Status = "idle" | "running" | "done";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const shift = ([a, b]: Span, d: number): Span => [a + d, b + d];
const progress = (t: number, [a, b]: Span) => clamp01((t - a) / (b - a));
const statusAt = (t: number, [a, b]: Span): Status =>
  t < a ? "idle" : t < b ? "running" : "done";

/* ------------------------------------------------------------------ canvas geometry */

const W = 1280;
const H = 470;
const MID = 255; // the main line
const BRANCH_Y = [115, 255, 395]; // centres of the three branch cards

const AGENT = { x: 220, y: MID - 65, w: 370, h: 130 };
const BRANCH = { x: 715, w: 330, h: 96 };
const SQUARE = 120;
const TRIGGER = { x: 10, y: MID - SQUARE / 2 };
const OUTPUT = { x: W - 10 - SQUARE, y: MID - SQUARE / 2 };

const outPath = (y: number) =>
  `M${AGENT.x + AGENT.w} ${MID} C${AGENT.x + AGENT.w + 75} ${MID} ${BRANCH.x - 75} ${y} ${BRANCH.x} ${y}`;
const inPath = (y: number) =>
  `M${BRANCH.x + BRANCH.w} ${y} C${BRANCH.x + BRANCH.w + 75} ${y} ${OUTPUT.x - 75} ${MID} ${OUTPUT.x} ${MID}`;

const BRANCHES: {
  icon: LucideIcon;
  title: string;
  sub: string;
  label: string;
  featured?: boolean;
}[] = [
  {
    icon: Smartphone,
    title: "Aplikasi iOS",
    sub: "Swift · SwiftUI · Widget",
    label: "Mobile",
    featured: true,
  },
  {
    icon: Database,
    title: "Backend & data",
    sub: "Supabase · PostgreSQL",
    label: "Data",
  },
  { icon: Globe, title: "Web", sub: "Next.js · Three.js", label: "Web" },
];

/* ------------------------------------------------------------------ pieces */

/** A thin lucide glyph drawn as a dotted line, like a plotter sketch. */
function DottedIcon({
  icon: Icon,
  className,
}: {
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={1.5}
      strokeDasharray="1.2 2.6"
      strokeLinecap="round"
      className={cn("text-[var(--foreground)]", className)}
    />
  );
}

function CheckMark({ on, className }: { on: boolean; className?: string }) {
  return (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.4 }}
      transition={{ type: "spring", stiffness: 500, damping: 26 }}
      className={cn(
        "grid h-5 w-5 place-items-center rounded-full bg-[var(--accent)] text-white",
        className,
      )}
    >
      <Check className="h-3 w-3" strokeWidth={3} />
    </motion.span>
  );
}

/** White card surface shared by every node; the running node gets an accent halo. */
function surface(s: Status, featured = false) {
  return cn(
    "relative border bg-white transition-[border-color,box-shadow] duration-500",
    featured && "bg-gradient-to-br from-white to-[#eef5ff]",
    s === "running"
      ? "border-[var(--accent)]/55 shadow-[0_0_0_5px_rgba(0,113,227,0.08),0_18px_40px_-16px_rgba(0,113,227,0.45)]"
      : featured
        ? "border-[var(--accent)]/25 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]"
        : "border-black/[0.07] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.3)]",
  );
}

function Handle({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] border transition-colors duration-500",
        lit
          ? "border-[var(--accent)] bg-[var(--accent)]"
          : "border-black/20 bg-white",
      )}
      style={{ left: x, top: y }}
    />
  );
}

function Pill({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <span
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-black/[0.08] bg-white px-3 py-1 text-[14px] text-[var(--muted)] shadow-[0_4px_12px_-6px_rgba(15,23,42,0.25)]"
      style={{ left: x, top: y }}
    >
      {children}
    </span>
  );
}

/**
 * One connection: the wire, a bright packet while the run passes through it, and afterwards a
 * soft light that keeps travelling along it for as long as the section is on screen.
 */
function Wire({
  d,
  p,
  ambient,
  speed,
  delay,
}: {
  d: string;
  p: number;
  ambient: boolean;
  speed: number;
  delay: number;
}) {
  const DASH = 0.12;
  return (
    <g>
      <path
        d={d}
        fill="none"
        strokeWidth={1.5}
        className={cn(
          "transition-[stroke] duration-700",
          p >= 1 ? "stroke-[var(--accent)]/35" : "stroke-black/[0.12]",
        )}
      />
      {p > 0 && p < 1 && (
        <path
          d={d}
          pathLength={1}
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          className="stroke-[var(--accent)]"
          strokeDasharray={`${DASH} 2`}
          strokeDashoffset={DASH - p * (1 + DASH)}
          style={{ filter: "drop-shadow(0 0 6px rgba(0,113,227,0.75))" }}
        />
      )}
      {ambient && (
        <path
          d={d}
          pathLength={1}
          fill="none"
          strokeWidth={2.5}
          strokeLinecap="round"
          className="workflow-flow stroke-[var(--accent)]"
          strokeDasharray="0.1 1"
          style={{
            animationDuration: `${speed}s`,
            animationDelay: `${delay}s`,
            filter: "drop-shadow(0 0 5px rgba(0,113,227,0.6))",
          }}
        />
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ run clock */

function useRun(reducedMotion: boolean) {
  const [t, setT] = useState(0);
  const [runs, setRuns] = useState(0);
  const raf = useRef(0);

  const run = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setRuns((r) => r + 1);
    if (reducedMotion) {
      setT(END);
      return;
    }
    setT(0);
    const start = performance.now();
    const tick = (now: number) => {
      const next = Math.min(END, (now - start) / 1000);
      setT(next);
      if (next < END) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [reducedMotion]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { t, runs, run };
}

/* ------------------------------------------------------------------ section */

export function Workflow() {
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.3 });
  const { t, runs, run } = useRun(reducedMotion);

  useEffect(() => {
    if (inView) run();
  }, [inView, run]);

  // the canvas is designed at 1280×470 and scaled to the available width
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setScale(entry.contentRect.width / W),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const started = runs > 0;
  const finished = started && t >= END;
  const ambient = finished && !reducedMotion;
  const at = (span: Span): Status => (started ? statusAt(t, span) : "idle");

  return (
    <section
      ref={sectionRef}
      aria-labelledby="workflow-title"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className="relative overflow-hidden bg-[linear-gradient(180deg,var(--background)_0%,var(--surface)_26%,var(--surface)_80%,var(--background)_100%)] px-6 py-20 [--mx:50%] [--my:60%] sm:px-10 sm:py-28"
    >
      {/* aurora: three soft lights drifting slowly behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="workflow-aurora absolute left-[8%] top-[30%] h-[520px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(0,113,227,0.16),transparent)]" />
        <div
          className="workflow-aurora absolute right-[4%] top-[45%] h-[560px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(191,90,242,0.12),transparent)]"
          style={{ animationDelay: "-6s", animationDuration: "22s" }}
        />
        <div
          className="workflow-aurora absolute left-[38%] top-[60%] h-[420px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.12),transparent)]"
          style={{ animationDelay: "-11s", animationDuration: "26s" }}
        />
      </div>
      {/* dotted grid, fading out towards the edges… */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(0,0,0,0.09)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_62%,black_30%,transparent_80%)]"
      />
      {/* …and lit up in the site's blue around the cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(0,113,227,0.75)_1.4px,transparent_1.6px)] [background-size:26px_26px] [mask-image:radial-gradient(240px_circle_at_var(--mx)_var(--my),black,transparent)]"
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.35em] text-[var(--accent)]">
              Alur kerja
            </p>
            <h2
              id="workflow-title"
              className="mt-4 text-balance font-[family-name:var(--font-display)] text-[2rem] font-semibold leading-[1.08] tracking-tight text-[var(--foreground)] sm:text-5xl"
            >
              Dari ide sampai rilis,{" "}
              <span className="text-[var(--muted)]">
                satu alur yang terus berjalan.
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-base leading-relaxed text-[var(--muted)]">
            Setiap ide saya urai sendiri, lalu saya bangun di tiga lapis
            sekaligus (aplikasi, data, dan web) sampai siap dirilis.
          </p>
        </div>

        {/* status bar: kept above the canvas so nothing fixed on the page can cover it */}
        <div className="relative z-10 mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/[0.06] bg-white/70 px-4 py-3 backdrop-blur sm:px-5">
          <p className="min-w-0 truncate font-mono text-[13px]">
            <span className="text-[var(--accent)]">Workflow ↘</span>
            <span className="ml-2 text-[var(--muted)]">
              satriadji / build-pipeline
            </span>
          </p>
          <div className="flex items-center gap-4 sm:gap-6">
            <span className="hidden items-center gap-2 font-mono text-[13px] text-[var(--muted)] sm:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/50" />
                <span className="relative h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Active · 24/7
            </span>
            <span className="font-mono text-[13px] tabular-nums text-[var(--foreground)]">
              {t.toFixed(2)}s
              <span className="ml-2 text-[var(--muted)]">
                {finished ? "berhasil" : started ? "berjalan…" : "siap"}
              </span>
            </span>
            <button
              type="button"
              onClick={run}
              className="group inline-flex h-10 items-center gap-2 rounded-full bg-[var(--foreground)] pl-3.5 pr-4 text-sm font-medium text-white transition-transform active:scale-[0.97]"
            >
              {finished ? (
                <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              Jalankan
            </button>
          </div>
        </div>

        {/* ---------------- tablet and up: the node canvas */}
        <div
          ref={frameRef}
          className="relative mt-10 hidden w-full lg:block"
          style={{ aspectRatio: `${W} / ${H}` }}
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ width: W, height: H, transform: `scale(${scale})` }}
          >
            <svg
              className="absolute inset-0"
              width={W}
              height={H}
              viewBox={`0 0 ${W} ${H}`}
              aria-hidden="true"
              overflow="visible"
            >
              {/* radar: still rings around me, with a ripple that keeps going out (and a
                  stronger one each time the workflow runs) */}
              <g transform={`translate(${AGENT.x + AGENT.w / 2} ${MID})`}>
                {[170, 280, 400, 530].map((r) => (
                  <circle
                    key={r}
                    r={r}
                    fill="none"
                    className="stroke-black/[0.06]"
                    strokeDasharray="2 7"
                  />
                ))}
                {!reducedMotion &&
                  [0, 1.6, 3.2].map((d) => (
                    <circle
                      key={d}
                      r={150}
                      fill="none"
                      strokeWidth={1.5}
                      className="workflow-ripple stroke-[var(--accent)]"
                      style={{ animationDelay: `${d}s` }}
                    />
                  ))}
                {runs > 0 && (
                  <motion.circle
                    key={runs}
                    fill="none"
                    className="stroke-[var(--accent)]"
                    initial={{ r: 150, opacity: 0.55, strokeWidth: 3 }}
                    animate={{ r: 620, opacity: 0, strokeWidth: 1 }}
                    transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                  />
                )}
              </g>
              <Wire
                d={`M${TRIGGER.x + SQUARE} ${MID} L${AGENT.x} ${MID}`}
                p={started ? progress(t, T.e1) : 0}
                ambient={ambient}
                speed={2.2}
                delay={0}
              />
              {BRANCH_Y.map((y, i) => (
                <Wire
                  key={`out-${y}`}
                  d={outPath(y)}
                  p={started ? progress(t, shift(T.fanOut, i * STAGGER)) : 0}
                  ambient={ambient}
                  speed={2.6}
                  delay={0.5 + i * 0.35}
                />
              ))}
              {BRANCH_Y.map((y, i) => (
                <Wire
                  key={`in-${y}`}
                  d={inPath(y)}
                  p={started ? progress(t, shift(T.fanIn, i * STAGGER)) : 0}
                  ambient={ambient}
                  speed={2.6}
                  delay={1.4 + i * 0.35}
                />
              ))}
            </svg>

            <Pill x={(TRIGGER.x + SQUARE + AGENT.x) / 2} y={MID}>
              Brief
            </Pill>
            {BRANCH_Y.map((y, i) => (
              <Pill
                key={BRANCHES[i].label}
                x={(AGENT.x + AGENT.w + BRANCH.x) / 2}
                y={(MID + y) / 2}
              >
                {BRANCHES[i].label}
              </Pill>
            ))}

            {/* trigger */}
            <SquareNode
              x={TRIGGER.x}
              y={TRIGGER.y}
              icon={MessageSquareText}
              title="Ide masuk"
              sub="Brief · klien · kampus"
              s={at(T.trigger)}
            />
            <Handle
              x={TRIGGER.x + SQUARE}
              y={MID}
              lit={started && t >= T.e1[0]}
            />

            {/* the agent: me */}
            <div
              className={cn(surface(at(T.agent)), "absolute rounded-[26px]")}
              style={{
                left: AGENT.x,
                top: AGENT.y,
                width: AGENT.w,
                height: AGENT.h,
              }}
            >
              <CheckMark
                on={at(T.agent) === "done"}
                className="absolute right-3 top-3"
              />
              <div className="flex h-full items-center gap-5 px-7">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[var(--surface)]">
                  <DottedIcon icon={ScanLine} className="h-9 w-9" />
                </div>
                <div className="min-w-0">
                  <p className="text-[24px] font-semibold leading-tight tracking-tight text-[var(--foreground)]">
                    Satriadji
                  </p>
                  <p className="mt-0.5 text-[15px] text-[var(--muted)]">
                    Fullstack developer
                  </p>
                  <p className="mt-2 whitespace-nowrap font-mono text-[13px] text-[var(--accent)]">
                    riset · desain · arsitektur
                  </p>
                </div>
              </div>
            </div>
            <Handle x={AGENT.x} y={MID} lit={started && t >= T.e1[1]} />
            <Handle
              x={AGENT.x + AGENT.w}
              y={MID}
              lit={started && t >= T.fanOut[0]}
            />

            {/* the three layers, built side by side */}
            {BRANCHES.map((b, i) => {
              const y = BRANCH_Y[i];
              const s = at(shift(T.branch, i * STAGGER));
              return (
                <div key={b.title}>
                  <div
                    className={cn(
                      surface(s, b.featured),
                      "absolute flex items-center gap-4 rounded-[22px] px-5",
                    )}
                    style={{
                      left: BRANCH.x,
                      top: y - BRANCH.h / 2,
                      width: BRANCH.w,
                      height: BRANCH.h,
                    }}
                  >
                    <div
                      className={cn(
                        "grid h-14 w-14 shrink-0 place-items-center rounded-2xl",
                        b.featured
                          ? "bg-[var(--accent)]/10"
                          : "bg-[var(--surface)]",
                      )}
                    >
                      <DottedIcon icon={b.icon} className="h-7 w-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 whitespace-nowrap text-[18px] font-medium leading-tight text-[var(--foreground)]">
                        {b.title}
                        {b.featured && (
                          <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white">
                            Utama
                          </span>
                        )}
                      </p>
                      <p className="mt-1 truncate text-[14px] text-[var(--muted)]">
                        {b.sub}
                      </p>
                    </div>
                    <CheckMark on={s === "done"} className="shrink-0" />
                  </div>
                  <Handle
                    x={BRANCH.x}
                    y={y}
                    lit={started && t >= shift(T.fanOut, i * STAGGER)[1]}
                  />
                  <Handle
                    x={BRANCH.x + BRANCH.w}
                    y={y}
                    lit={started && t >= shift(T.fanIn, i * STAGGER)[0]}
                  />
                </div>
              );
            })}

            {/* release */}
            <SquareNode
              x={OUTPUT.x}
              y={OUTPUT.y}
              icon={ArrowUpRight}
              title="Rilis"
              sub="App Store · Vercel"
              s={at(T.output)}
            />
            <Handle x={OUTPUT.x} y={MID} lit={started && t >= T.fanIn[1]} />
          </div>
        </div>

        {/* ---------------- phones: the same run as a vertical chain */}
        <MobileFlow
          className="mt-8 lg:hidden"
          t={t}
          started={started}
          ambient={ambient}
        />
      </div>
    </section>
  );
}

function SquareNode({
  x,
  y,
  icon,
  title,
  sub,
  s,
}: {
  x: number;
  y: number;
  icon: LucideIcon;
  title: string;
  sub: string;
  s: Status;
}) {
  return (
    <div className="absolute" style={{ left: x, top: y, width: SQUARE }}>
      <div
        className={cn(surface(s), "grid place-items-center rounded-[26px]")}
        style={{ height: SQUARE }}
      >
        <CheckMark on={s === "done"} className="absolute right-2.5 top-2.5" />
        <DottedIcon icon={icon} className="h-9 w-9" />
      </div>
      {/* labels may run wider than the node; they're centred under it */}
      <div className="absolute left-1/2 top-full mt-3 w-48 -translate-x-1/2 text-center">
        <p className="text-[17px] font-medium text-[var(--foreground)]">
          {title}
        </p>
        <p className="mt-0.5 text-[14px] text-[var(--muted)]">{sub}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ phones */

const MOBILE: {
  icon: LucideIcon;
  title: string;
  sub: string;
  span: Span;
  branch?: boolean;
}[] = [
  {
    icon: MessageSquareText,
    title: "Ide masuk",
    sub: "Brief · klien · kampus",
    span: T.trigger,
  },
  {
    icon: ScanLine,
    title: "Satriadji",
    sub: "Riset · desain · arsitektur",
    span: T.agent,
  },
  ...BRANCHES.map((b, i) => ({
    icon: b.icon,
    title: b.title,
    sub: b.sub,
    span: shift(T.branch, i * STAGGER),
    branch: true,
  })),
  {
    icon: ArrowUpRight,
    title: "Rilis",
    sub: "App Store · Vercel",
    span: T.output,
  },
];

function MobileFlow({
  t,
  started,
  ambient,
  className,
}: {
  t: number;
  started: boolean;
  ambient: boolean;
  className?: string;
}) {
  const fill = started ? clamp01(t / END) : 0;
  return (
    <ol className={cn("relative", className)}>
      {/* the wire, and the light filling it as the run goes */}
      <span className="absolute bottom-9 left-[27px] top-9 w-px bg-black/[0.12]" />
      <span
        className="absolute left-[27px] top-9 w-px bg-[var(--accent)] shadow-[0_0_8px_rgba(0,113,227,0.8)]"
        style={{ height: `calc((100% - 4.5rem) * ${fill})` }}
      />
      {/* once the run is through, a light keeps travelling down the wire */}
      {ambient && (
        <span className="pointer-events-none absolute bottom-9 left-[26px] top-9 w-[3px] overflow-hidden">
          <span className="workflow-drip absolute left-0 h-12 w-[3px] rounded-full bg-gradient-to-b from-transparent via-[var(--accent)] to-transparent shadow-[0_0_8px_rgba(0,113,227,0.8)]" />
        </span>
      )}
      {MOBILE.map((step) => {
        const s: Status = started ? statusAt(t, step.span) : "idle";
        return (
          <li
            key={step.title}
            className={cn(
              "relative flex items-center gap-4 py-2",
              step.branch && "pl-6",
            )}
          >
            {step.branch && (
              <span className="absolute left-[27px] top-1/2 h-px w-6 bg-black/[0.12]" />
            )}
            <div
              className={cn(
                surface(s),
                "grid h-14 w-14 shrink-0 place-items-center rounded-2xl",
              )}
            >
              <DottedIcon icon={step.icon} className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-[var(--foreground)]">
                {step.title}
              </p>
              <p className="truncate text-[13px] text-[var(--muted)]">
                {step.sub}
              </p>
            </div>
            <CheckMark on={s === "done"} className="shrink-0" />
          </li>
        );
      })}
    </ol>
  );
}
