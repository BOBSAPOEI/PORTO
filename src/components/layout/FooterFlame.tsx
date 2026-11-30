"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/useReducedMotion";

/* ------------------------------------------------------------------ value noise */

function makeNoise(seed: number) {
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = seed;
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const hash = (x: number, y: number) => perm[(perm[x & 255] + y) & 511] / 255;
  const fade = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  // three octaves of fractal noise, 0..1
  return (x: number, y: number) =>
    noise(x, y) * 0.57 +
    noise(x * 2.1, y * 2.1) * 0.29 +
    noise(x * 4.3, y * 4.3) * 0.14;
}

// the site's accents: blue → sky → violet → pink
const PALETTE = [
  [34, 195, 255], // cyan
  [0, 113, 227], // the site's blue
  [124, 77, 255], // violet
  [214, 80, 255], // magenta
  [255, 79, 154], // pink
];

function paletteAt(v: number) {
  const x = Math.min(0.9999, Math.max(0, v)) * (PALETTE.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = PALETTE[i];
  const b = PALETTE[i + 1];
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

const CELL = 4; // the flame shape is evaluated on a coarse grid; the grain is per pixel
const FPS = 30;

/**
 * A soft, stippled flame along the bottom of the page: fractal noise drifting upward, drawn as
 * scattered single-pixel grains in the site's blues, violets and pinks, fading to white above.
 */
export function FooterFlame({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const fbm = makeNoise(7);
    const hueNoise = makeNoise(31);
    let w = 0;
    let h = 0;
    let image: ImageData | null = null;
    let buf: Uint32Array | null = null;
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);
    let tint = new Uint32Array(0);
    // where the cursor has been: flames there fade out, then grow back as this decays
    let trail = new Float32Array(0);
    const pointer = { x: -1e4, y: -1e4, active: false };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      canvas.width = w;
      canvas.height = h;
      image = ctx.createImageData(w, h);
      buf = new Uint32Array(image.data.buffer);
      cols = Math.ceil(w / CELL) + 1;
      rows = Math.ceil(h / CELL) + 1;
      field = new Float32Array(cols * rows);
      tint = new Uint32Array(cols * rows);
      trail = new Float32Array(cols * rows);
    };

    const draw = (t: number) => {
      if (!image || !buf) return;
      // 0. the cursor trail: decay everywhere, then burn a soft hole where the cursor is
      const R = 110; // px
      for (let k = 0; k < trail.length; k++) trail[k] *= 0.94;
      if (pointer.active) {
        const c0 = Math.max(0, Math.floor((pointer.x - R) / CELL));
        const c1 = Math.min(cols - 1, Math.ceil((pointer.x + R) / CELL));
        const r0 = Math.max(0, Math.floor((pointer.y - R) / CELL));
        const r1 = Math.min(rows - 1, Math.ceil((pointer.y + R) / CELL));
        for (let cy = r0; cy <= r1; cy++) {
          for (let cx = c0; cx <= c1; cx++) {
            const d =
              Math.hypot(cx * CELL - pointer.x, cy * CELL - pointer.y) / R;
            if (d >= 1) continue;
            const k = cy * cols + cx;
            trail[k] = Math.min(1, trail[k] + (1 - d) * (1 - d) * 0.35);
          }
        }
      }

      // 1. the flame: intensity and colour per grid cell
      for (let cy = 0; cy < rows; cy++) {
        const yn = Math.min(1, (cy * CELL) / h); // 0 top → 1 bottom
        for (let cx = 0; cx < cols; cx++) {
          const xn = (cx * CELL) / w;
          // how high the flames reach at this x, breathing slowly
          const reach = 0.12 + 0.8 * fbm(xn * 3.4 + 3.1, t * 0.18);
          // tall, thin tongues: high x frequency, low y frequency, rising fast; a sideways
          // warp makes them lick and curl
          const warp = fbm(xn * 2.6 + 9, yn * 1.4 - t * 0.4);
          const tongue = fbm(xn * 11 + warp * 1.6, yn * 1.7 + t * 0.95);
          const heat = (yn - (1 - reach)) * 2.1 + (tongue - 0.5) * 1.7;
          // a narrow threshold keeps the edges crisp; the grain does the softening
          let v =
            heat <= 0
              ? 0
              : heat >= 0.16
                ? 1
                : (heat / 0.16) * (heat / 0.16) * (3 - 2 * (heat / 0.16));
          // denser at the root, airier at the tips, with smoky pockets inside the body
          const pocket = fbm(xn * 16 + 4, yn * 5 + t * 1.1);
          v *= (0.3 + 0.45 * yn) * (0.35 + pocket * 1.1);
          // the very bottom is always alight
          if (yn > 0.95) v = Math.max(v, 0.6);
          const k = cy * cols + cx;
          v *= 1 - trail[k];
          field[k] = v;
          const [r, g, b] = paletteAt(
            hueNoise(xn * 4.5 - t * 0.05, yn * 1.6 + t * 0.08) * 1.25 - 0.12,
          );
          tint[k] =
            (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
        }
      }
      // 2. the grain: each pixel lights up with a probability equal to the flame there
      buf.fill(0);
      for (let y = 0; y < h; y++) {
        const row = ((y / CELL) | 0) * cols;
        const off = y * w;
        for (let x = 0; x < w; x++) {
          const k = row + ((x / CELL) | 0);
          const v = field[k];
          if (v > 0.01 && Math.random() < v * 0.92) {
            // alpha varies a little per grain so the stipple has depth
            const a = (190 + Math.random() * 65) | 0;
            buf[off + x] = (tint[k] & 0x00ffffff) | (a << 24);
          }
        }
      }
      ctx.putImageData(image, 0, 0);
    };

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active =
        e.pointerType === "mouse" &&
        pointer.y > -110 &&
        pointer.y < r.height + 110;
    };
    const onLeave = () => (pointer.active = false);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now() / 1000);
    });
    ro.observe(canvas);

    if (reducedMotion) {
      draw(4);
      return () => {
        ro.disconnect();
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("pointerleave", onLeave);
      };
    }

    // only animate while it's on screen
    let visible = false;
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / FPS) return;
      last = now;
      draw(now / 1000);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    draw(performance.now() / 1000);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
