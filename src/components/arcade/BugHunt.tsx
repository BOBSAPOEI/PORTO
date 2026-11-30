"use client";

import { useEffect, useRef, useState } from "react";
import { fireConfetti } from "@/lib/confetti";
import { useHighScore } from "@/lib/highScore";
import { GameOverlay } from "./GameOverlay";

const DURATION = 30; // seconds
const SPLAT = ["#0071e3", "#22c3ff", "#7c4dff", "#ff4f9a"];
// syntax-highlight colours for the fake code behind the bugs
const TOKENS = ["#0071e3", "#7c4dff", "#d6409f", "#16a34a", "#c2410c", "#94a3b8"];

interface Bug {
  x: number;
  y: number;
  a: number; // heading
  speed: number;
  size: number;
  golden: boolean;
  phase: number;
  turn: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  r: number;
}
interface Float {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

type Phase = "idle" | "playing" | "over";

/** Squash the bugs crawling over the code before time runs out. Quick hits in a row build a combo. */
export function BugHunt() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(DURATION);
  const [combo, setCombo] = useState(1);
  const [newBest, setNewBest] = useState(false);
  const [best, submit] = useHighScore("bug-hunt");
  const startRef = useRef<() => void>(() => {});
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let code: { x: number; w: number; c: string }[][] = [];
    const bugs: Bug[] = [];
    const particles: Particle[] = [];
    const floats: Float[] = [];
    let running = false;
    let endAt = 0;
    let startedAt = 0;
    let points = 0;
    let chain = 1;
    let lastHit = 0;
    let shownTime = DURATION;
    let shake = 0;

    // fake code lines, regenerated on resize so they always fill the editor
    const buildCode = () => {
      code = [];
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const lines = Math.ceil(H / 22);
      for (let i = 0; i < lines; i++) {
        const row: { x: number; w: number; c: string }[] = [];
        let x = 52 + Math.floor(rnd() * 4) * 18;
        const end = W * (0.35 + rnd() * 0.55);
        while (x < end) {
          const w = 18 + rnd() * 70;
          row.push({ x, w, c: TOKENS[Math.floor(rnd() * TOKENS.length)] });
          x += w + 8;
        }
        code.push(row);
      }
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      buildCode();
    };

    const spawn = () => {
      const side = Math.floor(Math.random() * 4);
      const m = 20;
      const x = side === 0 ? -m : side === 1 ? W + m : Math.random() * W;
      const y = side === 2 ? -m : side === 3 ? H + m : Math.random() * H;
      const toward = Math.atan2(H / 2 - y, W / 2 - x) + (Math.random() - 0.5) * 1.2;
      const golden = running && Math.random() < 0.08;
      const level = running ? (performance.now() - startedAt) / 1000 : 0;
      bugs.push({
        x,
        y,
        a: toward,
        speed: (golden ? 150 : 55 + Math.random() * 45) + level * 2.4,
        size: golden ? 11 : 13 + Math.random() * 5,
        golden,
        phase: Math.random() * 10,
        turn: (Math.random() - 0.5) * 2,
      });
    };

    const drawBug = (b: Bug, t: number) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.a + Math.PI / 2);
      const s = b.size;
      const step = Math.sin(t * 18 + b.phase);
      ctx.strokeStyle = b.golden ? "#b7791f" : "#1d1d1f";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      // six legs that scuttle in alternating pairs
      for (let i = -1; i <= 1; i++) {
        const swing = step * (i === 0 ? -1 : 1) * 0.35;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * s * 0.3, i * s * 0.35);
          ctx.lineTo(side * s * 0.95, i * s * 0.45 + swing * s * side);
          ctx.stroke();
        }
      }
      // antennae
      ctx.beginPath();
      ctx.moveTo(-s * 0.15, -s * 0.85);
      ctx.quadraticCurveTo(-s * 0.4, -s * 1.3, -s * 0.55 + step * 1.5, -s * 1.4);
      ctx.moveTo(s * 0.15, -s * 0.85);
      ctx.quadraticCurveTo(s * 0.4, -s * 1.3, s * 0.55 - step * 1.5, -s * 1.4);
      ctx.stroke();
      // body
      const g = ctx.createLinearGradient(-s, -s, s, s);
      if (b.golden) {
        g.addColorStop(0, "#ffe27a");
        g.addColorStop(1, "#f59e0b");
      } else {
        g.addColorStop(0, "#3a3a3f");
        g.addColorStop(1, "#111114");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, s * 0.1, s * 0.55, s * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.7, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      // wing split and a shine
      ctx.strokeStyle = b.golden ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.45);
      ctx.lineTo(0, s * 0.8);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(-s * 0.22, -s * 0.15, s * 0.1, s * 0.22, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // eyes
      ctx.fillStyle = b.golden ? "#7c2d12" : "#22c3ff";
      ctx.beginPath();
      ctx.arc(-s * 0.13, -s * 0.78, s * 0.07, 0, Math.PI * 2);
      ctx.arc(s * 0.13, -s * 0.78, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (b.golden) {
        ctx.save();
        ctx.globalAlpha = 0.35 + Math.sin(t * 8) * 0.15;
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, s * 1.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    };

    const drawEditor = () => {
      // editor chrome
      ctx.fillStyle = "#fbfbfd";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f2f2f5";
      ctx.fillRect(0, 0, 40, H);
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "right";
      for (let i = 0; i < code.length; i++) {
        const y = 18 + i * 22;
        ctx.fillStyle = "#b8b8c0";
        ctx.fillText(String(i + 1), 30, y + 4);
        for (const tok of code[i]) {
          ctx.fillStyle = tok.c;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.roundRect(tok.x, y - 4, tok.w, 8, 4);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    };

    const hit = (px: number, py: number) => {
      let target = -1;
      let bestD = Infinity;
      for (let i = 0; i < bugs.length; i++) {
        const b = bugs[i];
        const d = Math.hypot(b.x - px, b.y - py);
        if (d < b.size + 16 && d < bestD) {
          bestD = d;
          target = i;
        }
      }
      const now = performance.now();
      if (target < 0) {
        if (running) {
          chain = 1;
          setCombo(1);
        }
        floats.push({ x: px, y: py, text: "meleset", life: 1, color: "#a1a1aa" });
        return;
      }
      const b = bugs[target];
      bugs.splice(target, 1);
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 60 + Math.random() * 180;
        particles.push({
          x: b.x,
          y: b.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 1,
          color: b.golden ? "#f59e0b" : SPLAT[i % SPLAT.length],
          r: 1.5 + Math.random() * 2.5,
        });
      }
      if (!running) return;
      chain = now - lastHit < 900 ? Math.min(5, chain + 1) : 1;
      lastHit = now;
      const gain = (b.golden ? 50 : 10) * chain;
      points += gain;
      shake = b.golden ? 8 : 3;
      setScore(points);
      setCombo(chain);
      floats.push({
        x: b.x,
        y: b.y,
        text: `+${gain}${chain > 1 ? ` ×${chain}` : ""}`,
        life: 1,
        color: b.golden ? "#d97706" : "#0071e3",
      });
    };

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      hit(e.clientX - r.left, e.clientY - r.top);
    };
    canvas.addEventListener("pointerdown", onPointer);

    startRef.current = () => {
      bugs.length = 0;
      particles.length = 0;
      floats.length = 0;
      points = 0;
      chain = 1;
      shownTime = DURATION;
      startedAt = performance.now();
      endAt = startedAt + DURATION * 1000;
      running = true;
      setScore(0);
      setCombo(1);
      setTime(DURATION);
      setNewBest(false);
      setPhase("playing");
      for (let i = 0; i < 4; i++) spawn();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let raf = 0;
    let last = performance.now();
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const t = now / 1000;

      if (running) {
        const left = Math.max(0, Math.ceil((endAt - now) / 1000));
        if (left !== shownTime) {
          shownTime = left;
          setTime(left);
        }
        if (now >= endAt) {
          running = false;
          const beat = submitRef.current(points);
          setNewBest(beat);
          setPhase("over");
          if (beat) fireConfetti({ count: 120 });
        }
      }
      const elapsed = running ? (now - startedAt) / 1000 : 0;
      const want = running ? Math.min(11, 4 + Math.floor(elapsed / 3.5)) : 3;
      if (bugs.length < want && Math.random() < (running ? 0.08 : 0.02)) spawn();

      for (let i = bugs.length - 1; i >= 0; i--) {
        const b = bugs[i];
        b.a += Math.sin(t * 2 + b.phase) * b.turn * dt * 1.8;
        b.x += Math.cos(b.a) * b.speed * dt;
        b.y += Math.sin(b.a) * b.speed * dt;
        // steer back inside once they've walked on
        const m = 24;
        if (b.x < m && Math.cos(b.a) < 0) b.a = Math.PI - b.a;
        if (b.x > W - m && Math.cos(b.a) > 0) b.a = Math.PI - b.a;
        if (b.y < m && Math.sin(b.a) < 0) b.a = -b.a;
        if (b.y > H - m && Math.sin(b.a) > 0) b.a = -b.a;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= 0.85;
        if (shake < 0.3) shake = 0;
      }
      drawEditor();
      for (const b of bugs) drawBug(b, t);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt * 1.8;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = "center";
      ctx.font = "600 15px ui-sans-serif, system-ui, -apple-system, sans-serif";
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        f.life -= dt * 1.4;
        if (f.life <= 0) {
          floats.splice(i, 1);
          continue;
        }
        f.y -= dt * 40;
        ctx.globalAlpha = Math.min(1, f.life * 2);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y - 14);
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-between gap-3 text-sm">
        <Stat label="Skor" value={score} />
        <Stat label="Combo" value={`×${combo}`} highlight={combo > 1} />
        <Stat label="Waktu" value={`${time}s`} warn={phase === "playing" && time <= 5} />
        <Stat label="Terbaik" value={best} />
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border)]">
        <canvas
          ref={canvasRef}
          className="block aspect-square w-full cursor-crosshair touch-none select-none sm:aspect-[16/9]"
          aria-label="Area permainan Bug Hunt"
        />
        {phase !== "playing" && (
          <GameOverlay
            title={phase === "over" ? `${score} poin` : "Bug Hunt"}
            subtitle={
              phase === "over"
                ? newBest
                  ? "Rekor baru! Kodenya bersih."
                  : `Rekor kamu ${best}. Coba lagi?`
                : "Kode lagi diserbu bug. Klik bug sebanyak mungkin dalam 30 detik. Klik beruntun = combo, bug emas = 50 poin."
            }
            action={phase === "over" ? "Main lagi" : "Mulai berburu"}
            onAction={() => startRef.current()}
          />
        )}
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  highlight,
  warn,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col rounded-xl bg-[var(--surface)] px-3 py-2">
      <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{label}</span>
      <span
        className={
          "font-mono text-base font-semibold tabular-nums transition-colors sm:text-lg " +
          (warn ? "text-[#ff3b30]" : highlight ? "text-[var(--accent)]" : "text-[var(--foreground)]")
        }
      >
        {value}
      </span>
    </div>
  );
}
