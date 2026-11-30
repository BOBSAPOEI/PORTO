"use client";

import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  RoundedBox,
} from "@react-three/drei";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  CubicBezierCurve,
  DoubleSide,
  type Group,
  MathUtils,
  type Mesh,
  RepeatWrapping,
  SRGBColorSpace,
  type Sprite,
  Vector2,
} from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

/* ================================================================== public types */

export type EmoteName = "wave" | "love" | "jump" | "dance" | "spin";
export interface EmoteRequest {
  name: EmoteName;
  id: number;
}

/* ================================================================== palette & words */

const SHELL = "#121316"; // glossy graphite
const ACCENT = "#0071e3"; // the site's blue
const GLOW = "#6fd8ff"; // LED eyes

// the languages and tools from the About section, written all over the character
const WORDS = [
  "swift",
  "swiftui",
  "typescript",
  "javascript",
  "react",
  "next.js",
  "node.js",
  "python",
  "java",
  "kotlin",
  "postgresql",
  "tailwind",
  "git",
  "supabase",
  "three.js",
  "widgetkit",
];
const SEPARATORS = ["  ·  ", "  —  ", "  /  ", "   "];

/* ================================================================== canvas helpers */

const MAX_ANISO = 16;

/**
 * Texture resolution follows the screen: the canvas is ~480px wide on desktops (4K-class textures
 * keep the type sharp there) but ~215px on phones, where 2K is already pixel-for-pixel and keeps
 * well inside mobile Safari's GPU memory budget.
 */
function textureScale() {
  if (typeof window === "undefined") return 1;
  return window.innerWidth >= 1024 ? 1 : 0.5;
}

function siteFont() {
  if (typeof document === "undefined") return "sans-serif";
  return getComputedStyle(document.body).fontFamily || "sans-serif";
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function finish(c: HTMLCanvasElement, wrap = false) {
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = MAX_ANISO;
  if (wrap) tex.wrapS = RepeatWrapping;
  return tex;
}

/** Writes `text` along a row so that it tiles exactly across the width (no seam at the wrap). */
function tileRow(
  g: CanvasRenderingContext2D,
  width: number,
  text: string,
  y: number,
) {
  const w = g.measureText(text).width;
  const copies = Math.max(1, Math.round(width / w));
  g.save();
  g.scale(width / (copies * w), 1);
  for (let i = 0; i < copies; i++) g.fillText(text, i * w, y);
  g.restore();
}

/** A deterministic shuffle so every row reads differently but renders the same each load. */
function rowText(seed: number) {
  const words = [...WORDS];
  for (let i = words.length - 1; i > 0; i--) {
    const j = (i * 7 + seed * 13) % (i + 1);
    [words[i], words[j]] = [words[j], words[i]];
  }
  const sep = SEPARATORS[seed % SEPARATORS.length];
  return words.slice(0, 6 + (seed % 4)).join(sep) + sep;
}

/**
 * Dense type wrapped around a surface (equirectangular): rows of every size and weight, the way
 * a sticker-bombed laptop looks. Used for the head and the torso.
 */
function wrapTextTexture(seedBase: number, rows: number, w = 4096, h = 2048) {
  const [c, g] = canvas(w, h);
  const font = siteFont();
  g.textBaseline = "middle";
  const sizes = [150, 96, 120, 72, 170, 88, 110, 64];
  const scale = h / 2048;
  const step = h / rows;
  for (let r = 0; r < rows; r++) {
    const seed = seedBase + r;
    const size = sizes[seed % sizes.length] * scale;
    const strong = size >= 110 * scale;
    const mono = seed % 3 === 1;
    g.font = `${strong ? 700 : seed % 2 ? 500 : 400} ${size}px ${
      mono ? "ui-monospace, Menlo, monospace" : font
    }`;
    g.fillStyle = `rgba(255,255,255,${strong ? 0.92 : 0.38 + (seed % 3) * 0.12})`;
    tileRow(g, w, rowText(seed), step * (r + 0.5));
  }
  return finish(c, true);
}

/** A strip of tape: coloured band with text and a slight sheen at the edges. */
function tapeTexture(text: string, bg: string, fg: string) {
  const q = textureScale();
  const [c, g] = canvas(4096 * q, 256 * q);
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  const sheen = g.createLinearGradient(0, 0, 0, c.height);
  sheen.addColorStop(0, "rgba(255,255,255,0.22)");
  sheen.addColorStop(0.18, "rgba(255,255,255,0)");
  sheen.addColorStop(0.82, "rgba(0,0,0,0)");
  sheen.addColorStop(1, "rgba(0,0,0,0.18)");
  g.fillStyle = sheen;
  g.fillRect(0, 0, c.width, c.height);
  g.font = `700 ${150 * q}px ${siteFont()}`;
  g.fillStyle = fg;
  g.textBaseline = "middle";
  tileRow(g, c.width, text, c.height / 2 + 6 * q);
  return finish(c);
}

function badgeTexture() {
  const [c, g] = canvas(1024, 768);
  g.fillStyle = "#f4f5f7";
  g.fillRect(0, 0, c.width, c.height);
  const font = siteFont();
  g.fillStyle = "#121316";
  g.font = `700 128px ${font}`;
  g.fillText("{ fullstack }", 64, 220);
  g.font = `600 62px ${font}`;
  g.fillStyle = ACCENT;
  g.fillText("SATRIADJI · iOS / WEB", 68, 340);
  g.fillStyle = "#121316";
  let x = 68;
  let i = 0;
  while (x < 640) {
    const w = [6, 12, 4, 18, 8, 4, 14, 6][i++ % 8];
    g.fillRect(x, 430, w, 230);
    x += w + 10;
  }
  g.font = `600 52px ${font}`;
  g.fillText("2026", 760, 650);
  return finish(c);
}

/** White rounded rectangle on black: the outline of the visor (and of its bezel). */
function roundedMask(margin: number, radius: number) {
  const [c, g] = canvas(1024, 512);
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  g.beginPath();
  g.roundRect(
    margin,
    margin,
    c.width - margin * 2,
    c.height - margin * 2,
    radius,
  );
  g.fill();
  const tex = new CanvasTexture(c);
  tex.anisotropy = MAX_ANISO;
  return tex;
}

function heartTexture() {
  const [c, g] = canvas(128, 128);
  g.fillStyle = "#ff5a8a";
  g.shadowColor = "rgba(255,90,138,0.8)";
  g.shadowBlur = 16;
  g.beginPath();
  g.moveTo(64, 104);
  g.bezierCurveTo(10, 66, 18, 22, 46, 22);
  g.bezierCurveTo(56, 22, 62, 30, 64, 36);
  g.bezierCurveTo(66, 30, 72, 22, 82, 22);
  g.bezierCurveTo(110, 22, 118, 66, 64, 104);
  g.fill();
  return finish(c);
}

/* ================================================================== LED face */

type Expression =
  "idle" | "happy" | "love" | "surprised" | "sleepy" | "dizzy" | "wink";

interface FaceState {
  expr: Expression;
  blink: number; // 0 open → 1 shut
  lx: number; // look offset, px
  ly: number;
  t: number;
}

const EYE_X = [362, 662];
const EYE_Y = 228;

function drawHeart(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
) {
  g.beginPath();
  g.moveTo(cx, cy + 0.42 * s);
  g.bezierCurveTo(
    cx - 0.6 * s,
    cy,
    cx - 0.5 * s,
    cy - 0.5 * s,
    cx - 0.2 * s,
    cy - 0.5 * s,
  );
  g.bezierCurveTo(
    cx - 0.08 * s,
    cy - 0.5 * s,
    cx,
    cy - 0.4 * s,
    cx,
    cy - 0.32 * s,
  );
  g.bezierCurveTo(
    cx,
    cy - 0.4 * s,
    cx + 0.08 * s,
    cy - 0.5 * s,
    cx + 0.2 * s,
    cy - 0.5 * s,
  );
  g.bezierCurveTo(
    cx + 0.5 * s,
    cy - 0.5 * s,
    cx + 0.6 * s,
    cy,
    cx,
    cy + 0.42 * s,
  );
  g.fill();
}

/** Paints the two glowing eyes for an expression onto the visor canvas. */
function drawFace(g: CanvasRenderingContext2D, f: FaceState) {
  g.shadowBlur = 0;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = GLOW;
  g.strokeStyle = GLOW;
  g.shadowColor = "#1aa6ff";
  g.shadowBlur = 42;
  g.lineCap = "round";
  g.lineJoin = "round";

  EYE_X.forEach((ex, i) => {
    const x = ex + f.lx;
    const y = EYE_Y + f.ly;
    const expr = f.expr === "wink" ? (i === 1 ? "happy" : "idle") : f.expr;
    switch (expr) {
      case "happy": {
        g.lineWidth = 34;
        g.beginPath();
        g.arc(x, y + 34, 66, Math.PI * 1.12, Math.PI * 1.88);
        g.stroke();
        break;
      }
      case "love": {
        const pulse = 1 + Math.sin(f.t * 9) * 0.07;
        drawHeart(g, x, y + 6, 190 * pulse);
        break;
      }
      case "surprised": {
        g.lineWidth = 26;
        g.beginPath();
        g.ellipse(x, y, 74, 86, 0, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.arc(x, y, 22, 0, Math.PI * 2);
        g.fill();
        break;
      }
      case "sleepy": {
        g.lineWidth = 26;
        g.beginPath();
        g.moveTo(x - 62, y + 30);
        g.quadraticCurveTo(x, y + 58, x + 62, y + 30);
        g.stroke();
        break;
      }
      case "dizzy": {
        g.lineWidth = 16;
        g.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.2) {
          const r = 6 + a * 5.4;
          const ang = a + f.t * 7 * (i ? -1 : 1);
          const px = x + Math.cos(ang) * r;
          const py = y + Math.sin(ang) * r;
          if (a === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke();
        break;
      }
      default: {
        // idle: big rounded eyes that squash shut to blink, with a sparkle
        const h = Math.max(16, 196 * (1 - f.blink));
        g.beginPath();
        g.roundRect(x - 66, y - h / 2, 132, h, 66);
        g.fill();
        if (f.blink < 0.4) {
          g.save();
          g.shadowBlur = 0;
          g.fillStyle = "#ffffff";
          g.beginPath();
          g.arc(x + 26, y - 46, 20, 0, Math.PI * 2);
          g.arc(x - 18, y + 34, 9, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }
    }
  });

  // rosy cheeks when it's happy or in love
  if (f.expr === "happy" || f.expr === "love" || f.expr === "wink") {
    g.save();
    g.fillStyle = "rgba(255,120,175,0.85)";
    g.shadowColor = "rgba(255,90,160,0.9)";
    g.shadowBlur = 30;
    for (const cx of [EYE_X[0] - 70, EYE_X[1] + 70]) {
      g.beginPath();
      g.ellipse(cx + f.lx * 0.6, 330 + f.ly * 0.6, 50, 24, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  // a small mouth that follows the mood
  const mx = 512 + f.lx * 0.7;
  const my = 372 + f.ly * 0.7;
  g.lineWidth = 14;
  g.beginPath();
  switch (f.expr) {
    case "happy":
    case "love":
    case "wink":
      g.moveTo(mx - 38, my - 8);
      g.arc(mx, my - 8, 38, 0, Math.PI);
      g.closePath();
      g.fill();
      break;
    case "surprised":
      g.ellipse(mx, my, 18, 22, 0, 0, Math.PI * 2);
      g.stroke();
      break;
    case "sleepy":
      g.ellipse(mx, my, 12 + Math.sin(f.t * 1.1) * 4, 10, 0, 0, Math.PI * 2);
      g.stroke();
      break;
    case "dizzy":
      g.moveTo(mx - 34, my);
      for (let i = 1; i <= 4; i++)
        g.quadraticCurveTo(
          mx - 34 + i * 17 - 8.5,
          my + (i % 2 ? -12 : 12),
          mx - 34 + i * 17,
          my,
        );
      g.stroke();
      break;
    default:
      g.arc(mx, my - 18, 26, Math.PI * 0.18, Math.PI * 0.82);
      g.stroke();
  }

  if (f.expr === "sleepy") {
    g.shadowBlur = 24;
    g.font = "700 64px ui-monospace, Menlo, monospace";
    const bob = Math.sin(f.t * 2) * 8;
    g.fillText("z", 800, 120 + bob);
    g.font = "700 44px ui-monospace, Menlo, monospace";
    g.fillText("z", 858, 74 - bob);
  }
}

/** Redraws the visor canvas and flags the texture for re-upload to the GPU. */
function paintFace(
  tex: CanvasTexture,
  g: CanvasRenderingContext2D,
  f: FaceState,
) {
  drawFace(g, f);
  tex.needsUpdate = true;
}

/* ================================================================== rig */

const HIP_Y = -1.74; // hips, in the character's own units (head centre is 0)
const TORSO_Y = -1.36;

// Neck: a fillet turned on a lathe, tangent to the torso's top cap at one end and to the
// underside of the head at the other, so the two bodies meet in one curve instead of a crease.
// Torso-local units (cap centred at y 0.12, radius 0.4). The top end sits slightly inside
// the head so its edge stays hidden when the head tilts.
const NECK_PROFILE = new CubicBezierCurve(
  new Vector2(0.346, 0.32),
  new Vector2(0.316, 0.372),
  new Vector2(0.37, 0.47),
  new Vector2(0.433, 0.5),
).getPoints(48);
const LEG_LEN = 0.3;
const SLEEP_AFTER = 20; // seconds without any pointer, touch, scroll or key activity

type Action = EmoteName | "wake";

const EMOTES: Record<
  Action,
  { dur: number; expr: (since: number) => Expression }
> = {
  wave: { dur: 2.3, expr: () => "happy" },
  love: { dur: 2.6, expr: () => "love" },
  jump: { dur: 1.3, expr: (s) => (s < 0.85 ? "surprised" : "happy") },
  dance: {
    dur: 2.8,
    expr: (s) => (Math.floor(s * 2.5) % 4 === 3 ? "wink" : "happy"),
  },
  spin: { dur: 2.6, expr: (s) => (s < 0.95 ? "surprised" : "dizzy") },
  wake: { dur: 0.8, expr: () => "surprised" },
};
const CLICK_ORDER: EmoteName[] = ["wave", "love", "jump", "dance", "spin"];

const smooth = (v: number) => {
  const x = MathUtils.clamp(v, 0, 1);
  return x * x * (3 - 2 * x);
};
/** 0 → 1 → 0 over an emote: eased in over `a` seconds, out over the last `b`. */
const envelope = (since: number, dur: number, a = 0.35, b = 0.4) =>
  smooth(since / a) * (1 - smooth((since - (dur - b)) / b));

/* ================================================================== pointer */

function usePagePointer() {
  const { gl } = useThree();
  const p = useRef({ x: 0, y: 0, moved: 0 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      p.current.x = MathUtils.clamp(
        ((e.clientX - (r.left + r.width / 2)) / r.width) * 2,
        -1.6,
        1.6,
      );
      p.current.y = MathUtils.clamp(
        ((e.clientY - (r.top + r.height / 2)) / r.height) * 2,
        -1.6,
        1.6,
      );
      p.current.moved = performance.now();
    };
    // scrolling and typing count as "someone's here" too (phones never send pointermove)
    const poke = () => (p.current.moved = performance.now());
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("scroll", poke, { passive: true });
    window.addEventListener("keydown", poke);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("scroll", poke);
      window.removeEventListener("keydown", poke);
    };
  }, [gl]);
  return p;
}

/* ================================================================== the character */

interface MascotProps {
  reducedMotion?: boolean;
  interactive?: boolean;
  emote?: EmoteRequest | null;
}

const HEARTS = 6;

export function Mascot({
  reducedMotion = false,
  interactive = true,
  emote = null,
}: MascotProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const actionRef = useRef<Group>(null);
  const upperRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);
  const antennaRef = useRef<Group>(null);
  const spring = useRef({ z: 0, x: 0, vz: 0, vx: 0, lift: 0, headY: 0 });
  const textRef = useRef<Mesh>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const foreL = useRef<Group>(null);
  const foreR = useRef<Group>(null);
  const legL = useRef<Group>(null);
  const legR = useRef<Group>(null);
  const footL = useRef<Group>(null);
  const footR = useRef<Group>(null);
  const hearts = useRef<(Sprite | null)[]>([]);
  const pointer = usePagePointer();

  const state = useRef({
    emote: null as null | { name: Action; start: number },
    pending: null as null | Action,
    clicks: 0,
    hovered: false,
    nextBlink: 2.5,
    nextWave: 1.6, // greets shortly after it appears
    asleep: false,
    heartsAt: -10,
    faceKey: "",
  });

  const textures = useMemo(() => {
    const q = textureScale();
    const [faceCanvas, faceCtx] = canvas(1024, 512);
    const face = new CanvasTexture(faceCanvas);
    face.colorSpace = SRGBColorSpace;
    face.anisotropy = MAX_ANISO;
    return {
      head: wrapTextTexture(1, 18, 4096 * q, 2048 * q),
      body: wrapTextTexture(40, 12, 2048 * q, 1024 * q),
      headTape: tapeTexture("SATRIADJI ®        ", ACCENT, "#ffffff"),
      tapeA: tapeTexture(
        "SWIFT · KOTLIN · TYPESCRIPT · PYTHON · ",
        ACCENT,
        "#ffffff",
      ),
      tapeB: tapeTexture("FULLSTACK / iOS / WEB / ", "#ffffff", "#121316"),
      badge: badgeTexture(),
      visorMask: roundedMask(10, 190),
      bezelMask: roundedMask(0, 200),
      heart: heartTexture(),
      face,
      faceCtx,
    };
  }, []);
  useEffect(
    () => () =>
      Object.values(textures).forEach(
        (t) => t instanceof CanvasTexture && t.dispose(),
      ),
    [textures],
  );

  // an emote picked from the buttons under the canvas
  useEffect(() => {
    if (emote) state.current.pending = emote.name;
  }, [emote]);

  // vertical swipes keep scrolling the page on phones; horizontal drags spin the character
  useEffect(() => {
    const el = controlsRef.current?.domElement;
    if (el) el.style.touchAction = "pan-y";
  }, [interactive]);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const s = state.current;
    s.pending = CLICK_ORDER[s.clicks++ % CLICK_ORDER.length];
  };

  useFrame((frame, delta) => {
    const t = frame.clock.elapsedTime;
    const s = state.current;
    const live = !reducedMotion;
    const { x, y, moved } = pointer.current;
    const k = 1 - Math.exp(-delta * 5);

    /* ---------- which action is playing */
    // before any activity, count from when the character appeared
    const idleFor = moved ? (performance.now() - moved) / 1000 : t;
    if (s.pending && live) {
      s.emote = { name: s.pending, start: t };
      if (s.pending === "love") s.heartsAt = t;
      s.asleep = false;
    }
    s.pending = null;
    if (live && !s.emote && t > s.nextWave && !s.asleep) {
      s.emote = { name: "wave", start: t };
      s.nextWave = t + 10 + Math.random() * 8;
    }
    if (live && !s.emote) {
      if (!s.asleep && idleFor > SLEEP_AFTER) s.asleep = true;
      else if (s.asleep && idleFor < 0.5) {
        s.asleep = false;
        s.emote = { name: "wake", start: t };
      }
    }
    if (s.emote && t - s.emote.start > EMOTES[s.emote.name].dur) {
      s.emote = null;
      s.nextWave = Math.max(s.nextWave, t + 6);
    }
    const name = s.emote?.name;
    const since = s.emote ? t - s.emote.start : 0;
    const e = s.emote ? envelope(since, EMOTES[s.emote.name].dur) : 0;

    /* ---------- body: breathing, weight shift, dance and jump */
    const sleepy = s.asleep && !s.emote;
    const breatheRate = sleepy ? 1.1 : 2.1;
    let breathe = live
      ? Math.sin(t * breatheRate) * (sleepy ? 0.022 : 0.014)
      : 0;
    let shiftX = live ? Math.sin(t * 0.75) * 0.035 : 0;
    let sway = live ? Math.sin(t * 0.75 + 0.6) * 0.03 : 0;
    let lift = 0;
    let crouch = 0;
    if (name === "dance") {
      shiftX += Math.sin(since * 6) * 0.07 * e;
      sway += Math.sin(since * 6 + 0.5) * 0.14 * e;
      breathe += Math.abs(Math.sin(since * 6)) * 0.05 * e;
    }
    if (name === "jump") {
      const p = since / EMOTES.jump.dur;
      if (p < 0.2) crouch = smooth(p / 0.2) * 0.1;
      else if (p < 0.72) lift = Math.sin(((p - 0.2) / 0.52) * Math.PI) * 0.55;
      else crouch = Math.sin(((p - 0.72) / 0.28) * Math.PI) * 0.08;
    }
    if (name === "wake") lift = Math.sin((since / 0.8) * Math.PI) * 0.12;

    if (actionRef.current) {
      actionRef.current.position.y = lift;
      actionRef.current.rotation.y =
        name === "spin" ? smooth(since / 0.95) * Math.PI * 2 : 0;
    }
    if (upperRef.current) {
      upperRef.current.position.set(shiftX, HIP_Y + breathe - crouch, 0);
      upperRef.current.rotation.z = sway;
      upperRef.current.rotation.x =
        (live ? Math.sin(t * breatheRate + 1) * 0.012 : 0) +
        (sleepy ? 0.12 : 0);
    }
    for (const [leg, foot, side] of [
      [legL, footL, -1],
      [legR, footR, 1],
    ] as const) {
      if (!leg.current) continue;
      leg.current.position.set(
        side * 0.17 + shiftX,
        HIP_Y + breathe - crouch,
        0,
      );
      const lean = Math.atan2(shiftX, LEG_LEN);
      leg.current.rotation.z = lean;
      // legs tuck up a little in the air
      leg.current.rotation.x = name === "jump" ? -lift * 0.5 : 0;
      leg.current.scale.y = 1 + breathe * 1.2 - crouch * 1.4;
      if (foot.current) foot.current.rotation.z = -lean;
    }

    /* ---------- arms: rest pose, blended towards each emote's pose by its envelope */
    const swing = live ? Math.sin(t * 1.5) * (sleepy ? 0.04 : 0.13) : 0;
    const elbow = -0.38 + (live ? Math.sin(t * 1.5 + 0.9) * 0.1 : 0);
    let lx = swing;
    let lz = -0.2;
    let lfx = elbow;
    let rx = -swing;
    let ry = 0;
    let rz = 0.2;
    let rfx = elbow;
    let rfz = 0;
    if (name === "wave") {
      rx = MathUtils.lerp(rx, 0.15, e);
      ry = MathUtils.lerp(0, -0.55, e);
      rz = MathUtils.lerp(rz, 2.2, e);
      rfx = MathUtils.lerp(rfx, -0.15, e);
      rfz = e * Math.sin(since * 11) * 0.5;
    } else if (name === "love") {
      // hands together over the chest
      lx = MathUtils.lerp(lx, -1.15, e);
      lz = MathUtils.lerp(lz, 0.45, e);
      lfx = MathUtils.lerp(lfx, -1.1, e);
      rx = MathUtils.lerp(rx, -1.15, e);
      rz = MathUtils.lerp(rz, -0.45, e);
      rfx = MathUtils.lerp(rfx, -1.1, e);
    } else if (name === "jump") {
      const up = smooth(lift / 0.4);
      lz = MathUtils.lerp(lz, -2.5, up);
      rz = MathUtils.lerp(rz, 2.5, up);
    } else if (name === "dance") {
      const beat = Math.sin(since * 6);
      lx = MathUtils.lerp(lx, beat * 0.9, e);
      lz = MathUtils.lerp(lz, -0.9 - beat * 0.5, e);
      lfx = MathUtils.lerp(lfx, -0.9, e);
      rx = MathUtils.lerp(rx, -beat * 0.9, e);
      rz = MathUtils.lerp(rz, 0.9 - beat * 0.5, e);
      rfx = MathUtils.lerp(rfx, -0.9, e);
    } else if (name === "spin") {
      const out = smooth(since / 0.3) * (1 - smooth((since - 0.95) / 0.3));
      lz = MathUtils.lerp(lz, -1.4, out);
      rz = MathUtils.lerp(rz, 1.4, out);
    }
    armL.current?.rotation.set(lx, 0, lz);
    foreL.current?.rotation.set(lfx, 0, 0);
    armR.current?.rotation.set(rx, ry, rz);
    foreR.current?.rotation.set(rfx, 0, rfz);

    /* ---------- head: follows the cursor, droops asleep, wobbles dizzy */
    if (headRef.current) {
      const dizzy = name === "spin" && since > 0.95;
      const wobble = dizzy ? Math.sin(since * 9) * 0.16 * e : 0;
      const tilt =
        name === "wave"
          ? -e * 0.12
          : name === "dance"
            ? Math.sin(since * 6) * 0.1 * e
            : 0;
      const h = headRef.current.rotation;
      h.y = MathUtils.lerp(h.y, sleepy ? 0 : x * 0.45, k);
      h.x = MathUtils.lerp(h.x, sleepy ? 0.28 : y * 0.25, k);
      h.z = MathUtils.lerp(h.z, tilt + wobble, Math.min(1, k * 2));
    }
    if (textRef.current && live) textRef.current.rotation.y += delta * 0.12;

    /* ---------- antenna: lags behind every move and wobbles back */
    if (antennaRef.current && headRef.current && live && delta > 0) {
      const sp = spring.current;
      const dt = Math.min(delta, 1 / 30);
      const liftVel = (lift - sp.lift) / dt;
      const turnVel = (headRef.current.rotation.y - sp.headY) / dt;
      sp.lift = lift;
      sp.headY = headRef.current.rotation.y;
      const targetZ =
        -(sway + headRef.current.rotation.z) * 2.2 - turnVel * 0.06;
      const targetX = liftVel * 0.18 - headRef.current.rotation.x * 0.8;
      sp.vz += ((targetZ - sp.z) * 90 - sp.vz * 7) * dt;
      sp.vx += ((targetX - sp.x) * 90 - sp.vx * 7) * dt;
      sp.z += sp.vz * dt;
      sp.x += sp.vx * dt;
      antennaRef.current.rotation.set(
        MathUtils.clamp(sp.x, -0.7, 0.7),
        0,
        MathUtils.clamp(sp.z + 0.12, -0.8, 0.8),
      );
    }

    /* ---------- face */
    let expr: Expression = "idle";
    if (s.emote) expr = EMOTES[s.emote.name].expr(since);
    else if (sleepy) expr = "sleepy";
    else if (s.hovered) expr = "happy";

    let blink = 0;
    if (live && expr === "idle") {
      const b = t - s.nextBlink;
      if (b > 0 && b < 0.18) blink = Math.sin((b / 0.18) * Math.PI);
      else if (b >= 0.18) s.nextBlink = t + 2.2 + Math.random() * 3;
    }
    const lookX = expr === "sleepy" ? 0 : x * 46;
    const lookY = expr === "sleepy" ? 10 : y * 30;
    const animated = expr === "love" || expr === "dizzy" || expr === "sleepy";
    const key = `${expr}|${blink.toFixed(2)}|${lookX.toFixed(0)}|${lookY.toFixed(0)}|${
      animated ? Math.round(t * 30) : 0
    }`;
    if (key !== s.faceKey) {
      s.faceKey = key;
      paintFace(textures.face, textures.faceCtx, {
        expr,
        blink,
        lx: lookX,
        ly: lookY,
        t,
      });
    }

    /* ---------- hearts float up after a "love" */
    hearts.current.forEach((heart, i) => {
      if (!heart) return;
      const age = t - s.heartsAt - i * 0.18;
      heart.visible = age > 0 && age < 1.8;
      if (!heart.visible) return;
      const side = i % 2 ? 1 : -1;
      heart.position.set(
        side * (0.45 + (i % 3) * 0.18) + Math.sin(age * 4 + i) * 0.08,
        0.7 + age * 0.9,
        0.5,
      );
      heart.scale.setScalar(
        0.22 * smooth(age / 0.25) * (1 - smooth((age - 1.3) / 0.5)),
      );
    });
  });

  const shell = (
    <meshPhysicalMaterial
      color={SHELL}
      roughness={0.32}
      metalness={0.1}
      clearcoat={1}
      clearcoatRoughness={0.12}
    />
  );

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 4]} intensity={2.2} />
      <pointLight position={[-3, 1, -2]} color={ACCENT} intensity={18} />
      {/* reflections from lights built in the scene: nothing is downloaded, so a blocked CDN
          (the "city" preset fetches an HDR file) can never take the page down */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 4, 4]}
          scale={[8, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#d6e6ff"
          position={[-5, 1, 2]}
          scale={[4, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color={ACCENT}
          position={[5, 0, -2]}
          scale={[4, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.6}
          position={[0, -4, 2]}
          scale={[10, 2, 1]}
        />
      </Environment>

      {/* fit the whole character into the square canvas */}
      <group
        scale={0.8}
        position={[0, 0.36, 0]}
        onClick={onClick}
        onPointerOver={() => (state.current.hovered = true)}
        onPointerOut={() => (state.current.hovered = false)}
      >
        <group ref={actionRef}>
          {/* everything above the hips sways and breathes on top of the legs */}
          <group ref={upperRef} position={[0, HIP_Y, 0]}>
            {/* ---------------- head */}
            <group position={[0, -HIP_Y, 0]}>
              <group ref={headRef} scale={[1.05, 0.96, 1.02]}>
                <mesh>
                  <sphereGeometry args={[1, 160, 112]} />
                  {shell}
                </mesh>
                {/* words all over the head, drifting slowly */}
                <mesh ref={textRef}>
                  <sphereGeometry args={[1.004, 160, 112]} />
                  <meshBasicMaterial
                    map={textures.head}
                    transparent
                    depthWrite={false}
                    toneMapped={false}
                  />
                </mesh>
                {/* visor: a graphite bezel and a black glass screen with the LED eyes */}
                <mesh>
                  <sphereGeometry
                    args={[1.01, 96, 48, Math.PI / 2 - 0.98, 1.96, 1.07, 0.99]}
                  />
                  <meshPhysicalMaterial
                    color="#5a616d"
                    metalness={0.7}
                    roughness={0.28}
                    clearcoat={1}
                    alphaMap={textures.bezelMask}
                    transparent
                  />
                </mesh>
                <mesh>
                  <sphereGeometry
                    args={[1.018, 96, 48, Math.PI / 2 - 0.92, 1.84, 1.11, 0.91]}
                  />
                  <meshPhysicalMaterial
                    color="#050a14"
                    roughness={0.08}
                    clearcoat={1}
                    clearcoatRoughness={0.04}
                    emissive="#ffffff"
                    emissiveMap={textures.face}
                    emissiveIntensity={1.7}
                    alphaMap={textures.visorMask}
                    transparent
                  />
                </mesh>
                {/* antenna: a springy stalk with a glowing bulb */}
                <group ref={antennaRef} position={[0.18, 0.97, 0.05]}>
                  <mesh position={[0, 0.13, 0]}>
                    <cylinderGeometry args={[0.018, 0.026, 0.26, 16]} />
                    {shell}
                  </mesh>
                  <mesh position={[0, 0.29, 0]}>
                    <sphereGeometry args={[0.09, 32, 24]} />
                    <meshStandardMaterial
                      color={ACCENT}
                      emissive={GLOW}
                      emissiveIntensity={1.4}
                      roughness={0.2}
                    />
                  </mesh>
                </group>
                {/* a strip of tape across the crown */}
                <group rotation={[-0.78, 0, 0.3]}>
                  <mesh>
                    <cylinderGeometry
                      args={[1.024, 1.024, 0.3, 128, 1, true, -1.25, 1.8]}
                    />
                    <meshStandardMaterial
                      map={textures.headTape}
                      roughness={0.55}
                      side={DoubleSide}
                    />
                  </mesh>
                </group>
              </group>
            </group>

            {/* ---------------- torso */}
            <group position={[0, TORSO_Y - HIP_Y, 0]}>
              <mesh>
                <capsuleGeometry args={[0.4, 0.24, 24, 96]} />
                {shell}
              </mesh>
              <mesh>
                <latheGeometry args={[NECK_PROFILE, 128]} />
                {shell}
              </mesh>
              <mesh>
                <capsuleGeometry args={[0.403, 0.24, 24, 96]} />
                <meshBasicMaterial
                  map={textures.body}
                  transparent
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh rotation={[0.06, 0.5, -0.14]} position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.412, 0.412, 0.11, 128, 1, true]} />
                <meshStandardMaterial
                  map={textures.tapeA}
                  roughness={0.45}
                  side={DoubleSide}
                />
              </mesh>
              <mesh rotation={[-0.05, -0.4, 0.12]} position={[0, -0.13, 0]}>
                <cylinderGeometry args={[0.414, 0.414, 0.1, 128, 1, true]} />
                <meshStandardMaterial
                  map={textures.tapeB}
                  roughness={0.45}
                  side={DoubleSide}
                />
              </mesh>
              <group
                position={[0.07, -0.03, 0.43]}
                rotation={[0, 0.12, -0.07]}
                scale={0.82}
              >
                <RoundedBox
                  args={[0.36, 0.27, 0.016]}
                  radius={0.018}
                  smoothness={4}
                >
                  <meshStandardMaterial color="#f4f5f7" roughness={0.55} />
                </RoundedBox>
                <mesh position={[0, 0, 0.0085]}>
                  <planeGeometry args={[0.34, 0.255]} />
                  <meshStandardMaterial map={textures.badge} roughness={0.55} />
                </mesh>
              </group>

              {/* arms: shoulder → elbow → mitten, each joint its own pivot */}
              {([-1, 1] as const).map((side) => (
                <group
                  key={side}
                  ref={side < 0 ? armL : armR}
                  position={[side * 0.37, 0.1, 0]}
                >
                  <mesh position={[0, -0.11, 0]}>
                    <capsuleGeometry args={[0.1, 0.08, 32, 96]} />
                    {shell}
                  </mesh>
                  <mesh position={[0, -0.1, 0]}>
                    <cylinderGeometry
                      args={[0.106, 0.106, 0.045, 96, 1, true]}
                    />
                    <meshStandardMaterial
                      map={textures.tapeA}
                      roughness={0.45}
                      side={DoubleSide}
                    />
                  </mesh>
                  <group
                    ref={side < 0 ? foreL : foreR}
                    position={[0, -0.22, 0]}
                  >
                    {/* elbow joint, so a bent arm reads as one limb instead of two capsules */}
                    <mesh>
                      <sphereGeometry args={[0.096, 64, 48]} />
                      {shell}
                    </mesh>
                    <mesh position={[0, -0.06, 0]}>
                      <capsuleGeometry args={[0.092, 0.06, 32, 96]} />
                      {shell}
                    </mesh>
                    <mesh position={[0, -0.2, 0.01]} scale={[1, 0.95, 0.88]}>
                      <sphereGeometry args={[0.135, 96, 72]} />
                      {shell}
                    </mesh>
                    <mesh position={[side * -0.08, -0.15, 0.07]}>
                      <sphereGeometry args={[0.05, 48, 36]} />
                      {shell}
                    </mesh>
                  </group>
                </group>
              ))}
            </group>
          </group>

          {/* ---------------- legs: hip pivots, shoes stay planted */}
          {([-1, 1] as const).map((side) => (
            <group
              key={side}
              ref={side < 0 ? legL : legR}
              position={[side * 0.17, HIP_Y, 0]}
            >
              <mesh position={[0, -0.08, 0]}>
                <capsuleGeometry args={[0.14, 0.05, 32, 96]} />
                {shell}
              </mesh>
              <mesh position={[0, -0.06, 0]} rotation={[0, side * 0.6, 0]}>
                <cylinderGeometry args={[0.146, 0.146, 0.05, 96, 1, true]} />
                <meshStandardMaterial
                  map={textures.tapeB}
                  roughness={0.45}
                  side={DoubleSide}
                />
              </mesh>
              <group
                ref={side < 0 ? footL : footR}
                position={[side * 0.01, -0.25, 0.05]}
              >
                <RoundedBox
                  args={[0.27, 0.15, 0.34]}
                  radius={0.07}
                  smoothness={6}
                >
                  {shell}
                </RoundedBox>
                <RoundedBox
                  args={[0.282, 0.045, 0.352]}
                  radius={0.02}
                  smoothness={4}
                  position={[0, -0.08, 0]}
                >
                  <meshStandardMaterial color="#f4f5f7" roughness={0.5} />
                </RoundedBox>
                <mesh position={[0, -0.08, 0.177]}>
                  <boxGeometry args={[0.12, 0.012, 0.002]} />
                  <meshBasicMaterial color={ACCENT} />
                </mesh>
              </group>
            </group>
          ))}

          {/* hearts for the "love" emote */}
          {Array.from({ length: HEARTS }, (_, i) => (
            <sprite
              key={i}
              ref={(el) => {
                hearts.current[i] = el;
              }}
              visible={false}
            >
              <spriteMaterial
                map={textures.heart}
                transparent
                depthWrite={false}
                toneMapped={false}
              />
            </sprite>
          ))}
        </group>
      </group>

      <ContactShadows
        position={[0, -1.32, 0]}
        opacity={0.35}
        scale={3}
        blur={2.6}
        far={1.5}
        color="#1d2a44"
      />

      {interactive && (
        <OrbitControls
          ref={controlsRef}
          enableZoom={false}
          enablePan={false}
          rotateSpeed={0.6}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={Math.PI / 2 - 0.3}
          maxPolarAngle={Math.PI / 2 + 0.3}
        />
      )}
    </>
  );
}
