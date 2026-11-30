"use client";

import { useEffect, useRef, useState } from "react";
import { fireConfetti } from "@/lib/confetti";
import { useHighScore } from "@/lib/highScore";
import { Stat } from "./BugHunt";
import { GameOverlay } from "./GameOverlay";

const STACK = [
  "Swift",
  "SwiftUI",
  "React",
  "Next.js",
  "TypeScript",
  "Tailwind",
  "Supabase",
  "Three.js",
  "Node.js",
  "Figma",
  "WidgetKit",
  "Postgres",
];
// hue walk through the site's palette: blue → violet → pink → cyan
const HUES = [211, 225, 250, 268, 290, 320, 335, 195];
const LAYER = 30;
const PERFECT = 5;

interface Layer {
  x: number;
  w: number;
  label: string;
  hue: number;
}
interface Chunk {
  x: number;
  y: number;
  w: number;
  vy: number;
  vx: number;
  rot: number;
  vr: number;
  hue: number;
}

type Phase = "idle" | "playing" | "over";

const hueAt = (i: number) => {
  const f = (i * 0.55) % HUES.length;
  const a = HUES[Math.floor(f)];
  const b = HUES[(Math.floor(f) + 1) % HUES.length];
  return a + (b - a) * (f % 1);
};

/** Drop each sliding block onto the tower; whatever hangs over the edge falls off. */
export function StackTower() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [best, submit] = useHighScore("stack-tower");
  const startRef = useRef<() => void>(() => {});
  const dropRef = useRef<() => void>(() => {});
  const phaseRef = useRef<Phase>("idle");
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
    phaseRef.current = phase;
  }, [submit, phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let layers: Layer[] = [];
    const chunks: Chunk[] = [];
    const rings: { y: number; x: number; w: number; life: number }[] = [];
    const texts: { text: string; y: number; life: number }[] = [];
    let cur: Layer & { dir: number; speed: number } = { x: 0, w: 0, label: "", hue: 0, dir: 1, speed: 0 };
    let running = false;
    let cam = 0;
    let perfects = 0;
    let baseW = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    };

    const reset = () => {
      baseW = Math.min(240, W * 0.5);
      layers = [{ x: (W - baseW) / 2, w: baseW, label: "Ide", hue: hueAt(0) }];
      chunks.length = 0;
      rings.length = 0;
      texts.length = 0;
      cam = 0;
      perfects = 0;
      next();
    };

    const next = () => {
      const top = layers[layers.length - 1];
      const n = layers.length;
      const fromLeft = n % 2 === 0;
      cur = {
        x: fromLeft ? 0 : W - top.w,
        w: top.w,
        label: STACK[(n - 1) % STACK.length],
        hue: hueAt(n),
        dir: fromLeft ? 1 : -1,
        speed: Math.min(420, 150 + n * 9),
      };
    };

    const drop = () => {
      if (!running) return;
      const top = layers[layers.length - 1];
      const n = layers.length;
      const y = n * LAYER;
      if (Math.abs(cur.x - top.x) <= PERFECT) {
        perfects++;
        // a run of perfect drops grows the block back a little
        const grow = perfects >= 3 ? Math.min(12, baseW - top.w) : 0;
        layers.push({ x: top.x - grow / 2, w: top.w + grow, label: cur.label, hue: cur.hue });
        rings.push({ x: top.x - grow / 2, w: top.w + grow, y, life: 1 });
        texts.push({ text: perfects > 1 ? `PERFECT ×${perfects}` : "PERFECT", y, life: 1 });
        setStreak(perfects);
      } else {
        const L = Math.max(cur.x, top.x);
        const R = Math.min(cur.x + cur.w, top.x + top.w);
        const overlap = R - L;
        perfects = 0;
        setStreak(0);
        if (overlap <= 0) {
          chunks.push({ x: cur.x, y, w: cur.w, vy: 0, vx: cur.dir * 60, rot: 0, vr: cur.dir * 0.02, hue: cur.hue });
          running = false;
          const height = layers.length - 1;
          const beat = submitRef.current(height);
          setNewBest(beat);
          setPhase("over");
          if (beat) fireConfetti({ count: 120 });
          return;
        }
        // the overhang breaks off and tumbles
        const offX = cur.x < top.x ? cur.x : R;
        const offW = cur.w - overlap;
        chunks.push({
          x: offX,
          y,
          w: offW,
          vy: 0,
          vx: (cur.x < top.x ? -1 : 1) * 40,
          rot: 0,
          vr: (cur.x < top.x ? -1 : 1) * 0.03,
          hue: cur.hue,
        });
        layers.push({ x: L, w: overlap, label: cur.label, hue: cur.hue });
      }
      setScore(layers.length - 1);
      next();
    };
    dropRef.current = drop;

    startRef.current = () => {
      reset();
      running = true;
      setScore(0);
      setStreak(0);
      setNewBest(false);
      setPhase("playing");
    };

    const block = (x: number, yTop: number, w: number, hue: number, label: string, alpha = 1) => {
      const depth = 10;
      ctx.globalAlpha = alpha;
      // top face, slanted back for a bit of depth
      ctx.fillStyle = `hsl(${hue} 95% 78%)`;
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x + depth, yTop - depth * 0.6);
      ctx.lineTo(x + w + depth, yTop - depth * 0.6);
      ctx.lineTo(x + w, yTop);
      ctx.closePath();
      ctx.fill();
      // side face
      ctx.fillStyle = `hsl(${hue} 70% 42%)`;
      ctx.beginPath();
      ctx.moveTo(x + w, yTop);
      ctx.lineTo(x + w + depth, yTop - depth * 0.6);
      ctx.lineTo(x + w + depth, yTop + LAYER - depth * 0.6);
      ctx.lineTo(x + w, yTop + LAYER);
      ctx.closePath();
      ctx.fill();
      // front face
      const g = ctx.createLinearGradient(0, yTop, 0, yTop + LAYER);
      g.addColorStop(0, `hsl(${hue} 90% 62%)`);
      g.addColorStop(1, `hsl(${hue} 80% 52%)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, yTop, w, LAYER);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(x, yTop, w, 1.5);
      if (label) {
        ctx.font = "600 12px ui-sans-serif, system-ui, -apple-system, sans-serif";
        const tw = ctx.measureText(label).width;
        if (tw + 10 < w) {
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.textAlign = "center";
          ctx.fillText(label, x + w / 2, yTop + LAYER / 2 + 4);
        }
      }
      ctx.globalAlpha = 1;
    };

    resize();
    reset();
    const ro = new ResizeObserver(() => {
      const oldW = W;
      resize();
      if (!running && Math.abs(W - oldW) > 1) reset();
    });
    ro.observe(canvas);

    const onPointer = () => {
      if (running) drop();
    };
    canvas.addEventListener("pointerdown", onPointer);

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

      // the sliding block bounces between the edges; in the attract screen it just drifts
      if (running || phaseRef.current === "idle") {
        cur.x += cur.dir * cur.speed * dt * (running ? 1 : 0.5);
        if (cur.x + cur.w > W + 10 && cur.dir > 0) cur.dir = -1;
        if (cur.x < -10 && cur.dir < 0) cur.dir = 1;
      }

      const towerTop = layers.length * LAYER;
      const target = Math.max(0, towerTop - H * 0.5);
      cam += (target - cam) * Math.min(1, dt * 5);
      // screen y of a layer whose bottom sits `y` above the ground
      const ground = H * 0.8;
      const sy = (y: number) => ground - y + cam;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // sky: white into a faint blue as the tower climbs
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      const climb = Math.min(1, cam / 1400);
      sky.addColorStop(0, `hsl(${215 + climb * 50} 90% ${97 - climb * 6}%)`);
      sky.addColorStop(1, "#ffffff");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // floating dots for parallax
      ctx.fillStyle = "rgba(0,113,227,0.08)";
      for (let i = 0; i < 26; i++) {
        const hx = Math.sin(i * 127.1) * 43758.5453;
        const hy = Math.sin(i * 311.7) * 24634.6345;
        const px = (hx - Math.floor(hx)) * W;
        const py = ((hy - Math.floor(hy)) * (H + 40) + cam * 0.35) % (H + 40) - 20;
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      // ground
      ctx.fillStyle = "#eef0f4";
      ctx.fillRect(0, sy(0), W, H);

      for (let i = 0; i < layers.length; i++) {
        const l = layers[i];
        const yTop = sy((i + 1) * LAYER);
        if (yTop > H + 20 || yTop < -LAYER - 20) continue;
        block(l.x, yTop, l.w, l.hue, l.label);
      }
      if (running || phaseRef.current === "idle") {
        block(cur.x, sy((layers.length + 1) * LAYER), cur.w, cur.hue, cur.label);
      }

      for (let i = chunks.length - 1; i >= 0; i--) {
        const c = chunks[i];
        c.vy += 900 * dt;
        c.y -= c.vy * dt;
        c.x += c.vx * dt;
        c.rot += c.vr;
        const yTop = sy(c.y + LAYER);
        if (yTop > H + 60) {
          chunks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(c.x + c.w / 2, yTop + LAYER / 2);
        ctx.rotate(c.rot);
        ctx.translate(-(c.x + c.w / 2), -(yTop + LAYER / 2));
        block(c.x, yTop, c.w, c.hue, "", 0.9);
        ctx.restore();
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life -= dt * 2;
        if (r.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        const grow = (1 - r.life) * 18;
        ctx.globalAlpha = r.life;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.strokeRect(r.x - grow, sy(r.y + LAYER) - grow, r.w + grow * 2, LAYER + grow * 2);
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = "center";
      ctx.font = "700 16px ui-sans-serif, system-ui, -apple-system, sans-serif";
      for (let i = texts.length - 1; i >= 0; i--) {
        const tx = texts[i];
        tx.life -= dt * 1.3;
        if (tx.life <= 0) {
          texts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.min(1, tx.life * 2);
        ctx.fillStyle = "#0071e3";
        ctx.fillText(tx.text, W / 2, sy(tx.y + LAYER) - 22 - (1 - tx.life) * 30);
        ctx.globalAlpha = 1;
      }

      // height marker
      if (layers.length > 1) {
        ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(29,29,31,0.45)";
        ctx.fillText(`${layers.length - 1} lantai`, 12, 20);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  // space bar drops too, while the game is running
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
      e.preventDefault();
      dropRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-between gap-3 text-sm">
        <Stat label="Tinggi" value={score} />
        <Stat label="Perfect" value={`×${streak}`} highlight={streak > 0} />
        <Stat label="Terbaik" value={best} />
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border)]">
        <canvas
          ref={canvasRef}
          className="block aspect-[4/5] w-full cursor-pointer touch-none select-none sm:aspect-[16/9]"
          aria-label="Area permainan Tech Stack Tower"
        />
        {phase !== "playing" && (
          <GameOverlay
            title={phase === "over" ? `${score} lantai` : "Tech Stack Tower"}
            subtitle={
              phase === "over"
                ? score === 0
                  ? "Meleset! Tunggu balok tepat di atas tumpukan, baru klik."
                  : newBest
                    ? "Rekor baru! Arsitekturnya kokoh."
                    : `Rekor kamu ${best} lantai. Susun lagi?`
                : "Susun stack teknologi setinggi mungkin. Klik (atau Spasi) untuk menjatuhkan balok, bagian yang lewat akan jatuh. Tepat sasaran = PERFECT."
            }
            action={phase === "over" ? "Susun ulang" : "Mulai menyusun"}
            onAction={() => startRef.current()}
          />
        )}
      </div>
    </div>
  );
}
