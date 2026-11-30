"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";
import "./lucky-slot.css";

/* ------------------------------------------------------------------ what the reels can spell */

interface Result {
  word: string; // up to 9 characters
  kick: string;
  title: string;
  line: string;
  href?: string;
  linkLabel?: string;
  jackpot?: boolean;
}

const EMAIL = "satriadjimukti@gmail.com";

const PROJECTS: Result[] = [
  {
    word: "SKKM APP",
    kick: "Proyek 01",
    title: "SKKM App",
    line: "Aplikasi iOS pengelola kredit kegiatan mahasiswa, lengkap dengan Widget dan Live Activity.",
    href: "/projects?p=skkm-app",
  },
  {
    word: "CALDER",
    kick: "Proyek 02",
    title: "Calder",
    line: "Landing page studio desain dengan animasi scroll yang halus, tanpa framework.",
    href: "/projects?p=calder",
  },
  {
    word: "CALDERS",
    kick: "Proyek 03",
    title: "Calders",
    line: "Studio desain yang dibangun ulang dengan Next.js, lengkap dengan mobile SVG yang bergoyang.",
    href: "/projects?p=calders",
  },
  {
    word: "JEWELS",
    kick: "Proyek 04",
    title: "Calder Jewels",
    line: "Toko perhiasan handmade dengan cincin 3D yang bisa diputar pakai kursor.",
    href: "/projects?p=calder-jewels",
  },
  {
    word: "DUKUN",
    kick: "Proyek 05",
    title: "Dukun",
    line: "Studio ritual bergaya Gen Z dengan karakter 3D dan kamera dolly-zoom.",
    href: "/projects?p=dukun",
  },
  {
    word: "HONEYMOON",
    kick: "Proyek 06",
    title: "Mint & Cream",
    line: "Film animasi bernarasi “The Honey Moon” yang berjalan mengikuti scroll.",
    href: "/projects?p=mint-and-cream",
  },
  {
    word: "MT CLADER",
    kick: "Proyek 07",
    title: "Mount Clader",
    line: "Pegunungan salju 3D yang tetap hidup saat berpindah halaman.",
    href: "/projects?p=mount-clader",
  },
  {
    word: "DEEP DIVE",
    kick: "Proyek 08",
    title: "Deep Calder",
    line: "Menyelam 4.800 meter ke laut dalam, dari es kristal 3D sampai bangkai Titanic.",
    href: "/projects?p=deep-calder",
  },
];

const ABOUT: Result = {
  word: "SATRIADJI",
  kick: "Tentang",
  title: "Halo, saya Satriadji.",
  line: "Fullstack developer dengan fokus iOS, nyaman pindah bahasa dari antarmuka sampai database.",
  href: "/experience",
  linkLabel: "Lihat pengalaman ↗",
};

const STATS: Result = {
  word: "8 PROYEK",
  kick: "Angka",
  title: "8 proyek, 21 teknologi",
  line: "Dari aplikasi iOS sampai web 3D, dari Swift sampai PostgreSQL.",
  href: "/projects",
  linkLabel: "Lihat semua proyek ↗",
};

const JACKPOT: Result = {
  word: "HIRE ME!!",
  kick: "Jackpot",
  title: "Ayo kerja bareng",
  line: "Kamu dapat jackpot! Ceritakan apa yang ingin kamu buat.",
  href: `mailto:${EMAIL}`,
  linkLabel: EMAIL,
  jackpot: true,
};

const REST = "PORTFOLIO";
const REELS = 9;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const TICKET_STEPS = 14;

/** Centres a word in the 9 reels; empty reels show a faint star. */
function layout(word: string) {
  const w = word.slice(0, REELS);
  const left = Math.floor((REELS - w.length) / 2);
  return Array.from({ length: REELS }, (_, i) => {
    const ch = w[i - left];
    return ch === undefined || ch === " " ? "★" : ch;
  });
}

const randomLetter = () =>
  ALPHABET[Math.floor(Math.random() * ALPHABET.length)];

/* ------------------------------------------------------------------ coins */

interface Coin {
  el: HTMLSpanElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  r: number;
}

/* ------------------------------------------------------------------ component */

type Key = "work" | "me" | "stats" | "hi";

export function LuckySlot() {
  const reducedMotion = usePrefersReducedMotion();

  const [letters, setLetters] = useState(() => layout(REST));
  const [landed, setLanded] = useState<boolean[]>(() =>
    Array(REELS).fill(true),
  );
  const [spinId, setSpinId] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [gold, setGold] = useState(false);
  const [ticket, setTicket] = useState<(Result & { no: number }) | null>(null);
  const [ticketStep, setTicketStep] = useState(0);
  const [pulls, setPulls] = useState(0);
  const [seen, setSeen] = useState<number[]>([]);
  const [jackpots, setJackpots] = useState(0);
  const [activeKey, setActiveKey] = useState<Key | null>(null);
  const [pull, setPull] = useState(0);
  const [hinted, setHinted] = useState(false);

  const machineRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const coinLayer = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const nextProject = useRef(0);
  const pullCount = useRef(0);
  const ticketNo = useRef(0);
  const busy = useRef(false);
  const lever = useRef({ pull: 0, vel: 0, dragging: false, startY: 0, raf: 0 });
  const tilt = useRef({ target: 0, cur: 0, raf: 0 });

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      cancelAnimationFrame(lever.current.raf);
      cancelAnimationFrame(tilt.current.raf);
    },
    [],
  );

  /* ---------- coins burst out of the ticket slot and fall off the screen */
  const burstCoins = useCallback(() => {
    const layer = coinLayer.current;
    const slot = slotRef.current?.getBoundingClientRect();
    if (!layer || !slot) return;
    const coins: Coin[] = Array.from({ length: 30 }, () => {
      const el = document.createElement("span");
      el.className = "ls-coin";
      el.textContent = "S";
      layer.appendChild(el);
      return {
        el,
        x: slot.left + slot.width / 2,
        y: slot.top,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 9,
        spin: (Math.random() - 0.5) * 30,
        r: 0,
      };
    });
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(2, (now - last) / 16.7);
      last = now;
      let alive = 0;
      for (const c of coins) {
        c.vy += 0.55 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.r += c.spin * dt;
        c.el.style.transform = `translate(${c.x}px, ${c.y}px) rotateY(${c.r * 6}deg) rotate(${c.r}deg)`;
        if (c.y < window.innerHeight + 60) alive++;
      }
      if (alive) requestAnimationFrame(step);
      else coins.forEach((c) => c.el.remove());
    };
    requestAnimationFrame(step);
  }, []);

  /* ---------- spin the reels to a result */
  const spin = useCallback(
    (result: Result) => {
      if (busy.current) return;
      busy.current = true;
      setHinted(true);
      setSpinning(true);
      setGold(false);
      setTicketStep(0); // the previous ticket slides back into the slot
      setPulls((p) => p + 1);
      setSpinId((n) => n + 1);
      setLanded(Array(REELS).fill(false));

      const target = layout(result.word);
      const quick = reducedMotion;
      const stopAt = Array.from({ length: REELS }, (_, i) =>
        quick ? 250 + i * 30 : 900 + i * 150,
      );
      const start = performance.now();
      const tick = window.setInterval(
        () => {
          const el = performance.now() - start;
          setLetters(
            target.map((ch, i) => (el < stopAt[i] ? randomLetter() : ch)),
          );
          setLanded(stopAt.map((s) => el >= s));
          if (el >= stopAt[REELS - 1]) {
            clearInterval(tick);
            finish();
          }
        },
        quick ? 40 : 65,
      );
      timers.current.push(tick);

      const finish = () => {
        setSpinning(false);
        // a tiny shake as the last reel lands
        if (!quick)
          machineRef.current?.animate(
            [
              { translate: "0 0" },
              { translate: "-3px 1px" },
              { translate: "3px -1px" },
              { translate: "-2px 0" },
              { translate: "0 0" },
            ],
            { duration: 280, easing: "ease-out" },
          );
        if (result.jackpot) {
          setGold(true);
          setJackpots((j) => j + 1);
          if (!quick) {
            // the window frame flashes gold ten times, and coins pour out
            frameRef.current?.animate(
              [
                { boxShadow: "0 0 0 0 rgba(255,196,0,0)" },
                {
                  boxShadow:
                    "0 0 0 0.9cqw rgba(255,196,0,0.95), 0 0 6cqw rgba(255,196,0,0.8)",
                },
                { boxShadow: "0 0 0 0 rgba(255,196,0,0)" },
              ],
              { duration: 220, iterations: 10 },
            );
            burstCoins();
          }
        }
        // print the ticket in little jerky steps, like a real ticket printer
        ticketNo.current += 1;
        setTicket({ ...result, no: ticketNo.current });
        for (let s = 1; s <= TICKET_STEPS; s++)
          later(() => setTicketStep(s), 250 + s * 50);
        later(() => (busy.current = false), 250 + TICKET_STEPS * 50);
      };
    },
    [burstCoins, reducedMotion],
  );

  /** Every plain pull spells the next project; every 6th pull is the jackpot. */
  const playNext = useCallback(() => {
    if (busy.current) return;
    pullCount.current += 1;
    if (pullCount.current % 6 === 0) return spin(JACKPOT);
    const i = nextProject.current % PROJECTS.length;
    nextProject.current += 1;
    setSeen((s) => (s.includes(i) ? s : [...s, i]));
    spin(PROJECTS[i]);
  }, [spin]);

  const press = (key: Key) => {
    if (busy.current) return;
    setActiveKey(key);
    if (key === "work") return autoPull(playNext);
    if (key === "me") return autoPull(() => spin(ABOUT));
    if (key === "stats") return autoPull(() => spin(STATS));
    autoPull(() => spin(JACKPOT));
  };

  const reset = () => {
    if (busy.current) return;
    setActiveKey(null);
    spinTo(REST);
  };
  /** Spins back to the resting word without printing a ticket. */
  const spinTo = (word: string) => {
    busy.current = true;
    setTicketStep(0);
    setGold(false);
    setSpinning(true);
    setSpinId((n) => n + 1);
    const target = layout(word);
    const stopAt = Array.from({ length: REELS }, (_, i) =>
      reducedMotion ? 200 + i * 20 : 600 + i * 100,
    );
    const start = performance.now();
    const tick = window.setInterval(() => {
      const el = performance.now() - start;
      setLetters(target.map((ch, i) => (el < stopAt[i] ? randomLetter() : ch)));
      setLanded(stopAt.map((s) => el >= s));
      if (el >= stopAt[REELS - 1]) {
        clearInterval(tick);
        setSpinning(false);
        setTicket(null);
        busy.current = false;
      }
    }, 60);
    timers.current.push(tick);
  };

  /* ---------- the lever: drag it down, or click and it pulls itself */
  const springBack = () => {
    const L = lever.current;
    cancelAnimationFrame(L.raf);
    const step = () => {
      L.vel = (L.vel + (0 - L.pull) * 0.12) * 0.78;
      L.pull += L.vel;
      if (Math.abs(L.pull) < 0.002 && Math.abs(L.vel) < 0.002) {
        L.pull = 0;
        setPull(0);
        return;
      }
      setPull(L.pull);
      L.raf = requestAnimationFrame(step);
    };
    L.raf = requestAnimationFrame(step);
  };

  function autoPull(then: () => void) {
    if (busy.current) return;
    const L = lever.current;
    cancelAnimationFrame(L.raf);
    const from = performance.now();
    const dur = reducedMotion ? 120 : 320;
    const step = (now: number) => {
      const p = Math.min(1, (now - from) / dur);
      L.pull = p * p * (3 - 2 * p);
      setPull(L.pull);
      if (p < 1) L.raf = requestAnimationFrame(step);
      else {
        then();
        L.vel = 0;
        springBack();
      }
    };
    L.raf = requestAnimationFrame(step);
  }

  const onLeverDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (busy.current) return;
    const L = lever.current;
    cancelAnimationFrame(L.raf);
    L.dragging = true;
    L.startY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onLeverMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const L = lever.current;
    if (!L.dragging) return;
    const travel = (machineRef.current?.offsetWidth ?? 600) * 0.32;
    L.pull = Math.min(1, Math.max(0, (e.clientY - L.startY) / travel));
    setPull(L.pull);
  };
  const onLeverUp = () => {
    const L = lever.current;
    if (!L.dragging) return;
    L.dragging = false;
    if (L.pull < 0.04) {
      // a plain click: pull it all the way automatically
      autoPull(playNext);
      return;
    }
    if (L.pull > 0.5) playNext();
    L.vel = 0;
    springBack();
  };

  /* ---------- the machine turns a little towards the mouse */
  const onStagePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const T = tilt.current;
    T.target = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 4;
    if (T.raf) return;
    const step = () => {
      T.cur += (T.target - T.cur) * 0.08;
      if (machineRef.current)
        machineRef.current.style.setProperty(
          "--tilt",
          `${T.cur.toFixed(2)}deg`,
        );
      if (Math.abs(T.target - T.cur) > 0.01)
        T.raf = requestAnimationFrame(step);
      else T.raf = 0;
    };
    T.raf = requestAnimationFrame(step);
  };

  /* ---------- lever geometry: the rod swings towards you and down */
  const rodScale = 1 - 2 * pull;
  const ballLift = pull * 2; // in rod lengths
  const ballScale = 1 + 0.32 * Math.sin(pull * Math.PI);

  return (
    <section aria-labelledby="lucky-title" className="ls-section">
      <div className="ls-heading">
        <p className="ls-eyebrow">
          <span className="ls-dot" aria-hidden="true" />
          Portofolio · Tarik untuk main
        </p>
        <h2 id="lucky-title" className="ls-title">
          Coba keberuntunganmu, <span>tarik tuasnya.</span>
        </h2>
        <p className="ls-sub">
          Setiap tarikan memutar gulungan sampai mengeja salah satu proyek saya,
          lalu mesinnya mencetak tiket. <strong>Tarik tuasnya ke bawah</strong>,
          atau tekan tombol di mesin.
        </p>
      </div>

      <div className="ls-stage" onPointerMove={onStagePointer}>
        <div
          ref={machineRef}
          className={cn("ls-machine", spinning && "is-spinning")}
        >
          <div className="ls-floor" aria-hidden="true" />

          <div className="ls-cabinet">
            <span className="ls-gloss" aria-hidden="true" />

            {/* dome */}
            <div className="ls-dome">
              <span className="ls-bulbs" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
                ))}
              </span>
              <span className="ls-dome-text">
                Satriadji&apos;s Lucky Portfolio
              </span>
              <span className="ls-bulbs" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <i
                    key={i}
                    style={{ animationDelay: `${0.36 + i * 0.12}s` }}
                  />
                ))}
              </span>
            </div>

            {/* window with the nine reels */}
            <div ref={frameRef} className="ls-frame">
              <div className="ls-glass" aria-live="polite">
                <span className="sr-only">
                  {spinning
                    ? "Berputar…"
                    : letters.join("").replaceAll("★", " ").trim()}
                </span>
                {letters.map((ch, i) => (
                  <div key={i} className="ls-reel" aria-hidden="true">
                    <span className="ls-peek ls-peek-top" />
                    <span
                      key={`${spinId}-${landed[i]}`}
                      className={cn(
                        "ls-tile",
                        ch === "★" && "is-star",
                        gold && "is-gold",
                        !landed[i] && !reducedMotion && "is-blur",
                        landed[i] &&
                          spinId > 0 &&
                          !reducedMotion &&
                          "is-landed",
                      )}
                    >
                      {ch}
                    </span>
                    <span className="ls-peek ls-peek-bottom" />
                  </div>
                ))}
                <span className="ls-reflect" aria-hidden="true" />
              </div>
            </div>

            {/* button deck */}
            <div className="ls-deck">
              <div className="ls-keys">
                {(
                  [
                    ["work", "Karya"],
                    ["me", "Aku"],
                    ["stats", "Stats"],
                    ["hi", "Hai"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => press(key)}
                    className={cn("ls-key", activeKey === key && "is-active")}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="ls-display" aria-label="Skor">
                <span>
                  <small>Tarikan</small>
                  {String(pulls).padStart(3, "0")}
                </span>
                <span>
                  <small>Proyek</small>
                  {seen.length}/{PROJECTS.length}
                </span>
                <span>
                  <small>Jackpot</small>
                  {jackpots}
                </span>
              </div>
              <button
                type="button"
                onClick={reset}
                className="ls-round"
                aria-label="Kembali ke PORTFOLIO"
                title="Reset"
              />
              <button
                type="button"
                onClick={() => press("work")}
                className="ls-spin"
                aria-label="Putar"
              >
                <span>Spin</span>
              </button>
            </div>

            {/* lower door with the ticket slot */}
            <div className="ls-door">
              <div ref={slotRef} className="ls-slot" />
              <span className="ls-door-label">Tiket keluar di sini</span>
              {/* the ticket prints down out of the slot */}
              <div className="ls-ticket-clip">
                {ticket && (
                  <article
                    className={cn("ls-ticket", ticket.jackpot && "is-jackpot")}
                    style={{
                      transform: `translateY(${(ticketStep / TICKET_STEPS - 1) * 100}%)`,
                    }}
                    aria-hidden={ticketStep < TICKET_STEPS}
                  >
                    <p className="ls-ticket-top">
                      <span>Tiket Nº {String(ticket.no).padStart(3, "0")}</span>
                      <span>{ticket.kick}</span>
                    </p>
                    <h3>{ticket.title}</h3>
                    <p className="ls-ticket-line">{ticket.line}</p>
                    {ticket.href &&
                      (ticket.href.startsWith("mailto:") ? (
                        <a href={ticket.href}>{ticket.linkLabel}</a>
                      ) : (
                        <Link href={ticket.href} scroll={false}>
                          {ticket.linkLabel ?? "Lihat proyeknya ↗"}
                        </Link>
                      ))}
                  </article>
                )}
              </div>
            </div>

            <div className="ls-base" aria-hidden="true" />
          </div>

          {/* lever on the right side */}
          <div
            className="ls-lever"
            role="button"
            tabIndex={0}
            aria-label="Tarik tuas untuk memutar"
            onPointerDown={onLeverDown}
            onPointerMove={onLeverMove}
            onPointerUp={onLeverUp}
            onPointerCancel={onLeverUp}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                e.preventDefault();
                autoPull(playNext);
              }
            }}
          >
            <span className="ls-hub" aria-hidden="true" />
            <span
              className="ls-rod"
              aria-hidden="true"
              style={{ transform: `scaleY(${rodScale})` }}
            />
            <span
              className="ls-ball"
              aria-hidden="true"
              style={{
                transform: `translateY(calc(var(--rod) * ${ballLift})) scale(${ballScale})`,
              }}
            />
          </div>
          <span
            className={cn("ls-hint", hinted && "is-gone")}
            aria-hidden="true"
          >
            ↓ Tarik ke bawah
          </span>
        </div>
      </div>

      <div ref={coinLayer} className="ls-coins" aria-hidden="true" />
    </section>
  );
}
