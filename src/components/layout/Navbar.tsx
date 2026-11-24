"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { ArrowUpRight, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { trackThumbnail, useMusicPlayer } from "@/lib/musicPlayer";
import { cn } from "@/lib/utils";
import { LocalTime } from "./nav/LocalTime";
import { Monogram } from "./nav/Monogram";
import { RollText } from "./nav/RollText";

const links = [
  { label: "Tentang", href: "/about" },
  { label: "Pengalaman", href: "/experience" },
  { label: "Proyek", href: "/projects" },
  { label: "Kontak", href: "/contact" },
];

const socials = [
  { label: "Email", href: "mailto:satriadjimukti@gmail.com" },
  { label: "GitHub", href: "https://github.com/BOBSAPOEI" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/muhammad-satriadji-mukti-4ab667422/",
  },
  { label: "Instagram", href: "https://instagram.com/satriadjii" },
];

const EASE = [0.22, 1, 0.36, 1] as const;
/** Below this the bar always stays in view. */
const TUCK_AFTER = 320;

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // close the menu on any navigation, including the iOS back-swipe (which skips the link handlers)
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  const { scrollY, scrollYProgress } = useScroll();
  const [compact, setCompact] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);

  // once the page moves, the full-width bar folds into a floating capsule; while reading downwards it
  // tucks away, and it slides back the moment the visitor scrolls up
  useMotionValueEvent(scrollY, "change", (y) => {
    const delta = y - (scrollY.getPrevious() ?? y);
    setCompact(y > 40);
    if (y < TUCK_AFTER || delta < -4) setTucked(false);
    else if (delta > 4) setTucked(true);
  });

  // the open menu covers the page: freeze it underneath and let Escape close it
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const capsule = compact && !open;

  return (
    <MotionConfig reducedMotion="user">
      <motion.header
        initial={false}
        animate={{ y: tucked && !open ? "-140%" : "0%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)] sm:px-5"
      >
        <nav
          aria-label="Navigasi utama"
          className={cn(
            "mx-auto grid grid-cols-[1fr_auto_1fr] items-center rounded-full border transition-[max-width,padding,background-color,border-color,box-shadow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
            capsule
              ? "max-w-full border-black/[0.07] bg-white/75 p-1.5 shadow-[0_10px_34px_-14px_rgba(15,23,42,0.32),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl md:max-w-[40rem]"
              : "max-w-6xl border-transparent bg-transparent py-2.5 pl-3 pr-1.5 sm:pl-5",
          )}
        >
          <Link
            href="/"
            onClick={() => setOpen(false)}
            aria-label="Satriadji, ke beranda"
            className="col-start-1 flex items-center gap-2.5 justify-self-start rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50"
          >
            <Monogram progress={scrollYProgress} />
            {/* in the desktop capsule only the monogram stays */}
            <span
              className={cn(
                "max-w-[7rem] overflow-hidden whitespace-nowrap font-[family-name:var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--foreground)] transition-[max-width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                capsule && "md:max-w-0 md:opacity-0",
              )}
            >
              Satriadji<span className="text-[var(--accent)]">.</span>
            </span>
          </Link>

          <ul
            className="col-start-2 hidden items-center md:flex"
            onMouseLeave={() => setHovered(null)}
          >
            {links.map((link, i) => {
              const active = pathname === link.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onMouseEnter={() => setHovered(link.href)}
                    onFocus={() => setHovered(link.href)}
                    onBlur={() => setHovered(null)}
                    className="group relative flex items-center rounded-full px-3.5 py-2 text-[14px] outline-none lg:px-4"
                  >
                    {/* one pill that glides to whichever link is under the pointer */}
                    <AnimatePresence>
                      {hovered === link.href && (
                        <motion.span
                          layoutId="nav-hover"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 40,
                            opacity: { duration: 0.2 },
                          }}
                          className="absolute inset-0 rounded-full bg-black/[0.05]"
                        />
                      )}
                    </AnimatePresence>
                    <RollText
                      text={link.label}
                      className={cn(
                        "relative transition-colors duration-300",
                        active
                          ? "text-[var(--foreground)]"
                          : "text-[var(--muted)] group-hover:text-[var(--foreground)]",
                      )}
                    />
                    <span
                      aria-hidden="true"
                      className="relative -top-1.5 ml-0.5 font-mono text-[9px] text-[var(--muted)]/70"
                    >
                      0{i + 1}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute bottom-[3px] left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-[var(--accent)]"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* pinned to the last column: on phones the links are hidden and wouldn't hold the middle one */}
          <div className="col-start-3 flex items-center gap-3 justify-self-end">
            <LocalTime
              className={cn(
                "hidden overflow-hidden transition-[max-width,opacity] duration-500 lg:inline-block",
                capsule
                  ? "lg:max-w-0 lg:opacity-0"
                  : "lg:max-w-[9rem] lg:opacity-100",
              )}
            />
            <Link
              href="/contact"
              className="group hidden h-10 items-center gap-2 rounded-full bg-[var(--foreground)] pl-4 pr-1.5 text-[13px] font-medium text-white outline-none transition-shadow duration-300 hover:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 md:flex"
            >
              <RollText text="Hubungi" />
              {/* the arrow flies out to the top right while a new one arrives from the bottom left */}
              <span className="relative grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-white/[0.14]">
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-y-4 group-hover:translate-x-4" />
                <ArrowUpRight className="absolute h-3.5 w-3.5 -translate-x-4 translate-y-4 transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:translate-x-0 group-hover:translate-y-0" />
              </span>
            </Link>

            <div className="flex items-center md:hidden">
              <NavMusicButton />
              {/* two bars that cross into an X */}
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="relative grid h-11 w-11 place-items-center rounded-full text-[var(--foreground)]"
                aria-label={open ? "Tutup menu" : "Buka menu"}
                aria-expanded={open}
                aria-controls="mobile-menu"
              >
                <span
                  className={cn(
                    "absolute h-[1.5px] w-[22px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    open ? "rotate-45" : "-translate-y-[4px]",
                  )}
                />
                <span
                  className={cn(
                    "absolute h-[1.5px] rounded-full bg-current transition-[transform,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    open
                      ? "w-[22px] -rotate-45"
                      : "w-[14px] translate-x-[4px] translate-y-[4px]",
                  )}
                />
              </button>
            </div>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.3 } }}
            exit={{ opacity: 0, transition: { duration: 0.3, delay: 0.15 } }}
            className="fixed inset-0 z-[45] bg-white/85 backdrop-blur-2xl md:hidden"
          >
            <nav
              aria-label="Menu utama"
              className="flex h-full flex-col justify-between overflow-y-auto overscroll-contain px-6 pb-[calc(env(safe-area-inset-bottom)+1.75rem)] pt-[calc(env(safe-area-inset-top)+6.5rem)]"
            >
              <ul className="flex flex-col">
                {links.map((link, i) => {
                  const active = pathname === link.href;
                  return (
                    <li
                      key={link.href}
                      className="border-b border-[var(--border)]"
                    >
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        aria-label={link.label}
                        className="flex items-center gap-4 py-4"
                      >
                        <span className="w-6 font-mono text-[11px] text-[var(--muted)]">
                          0{i + 1}
                        </span>
                        {/* letters rise one after another from below the baseline */}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex overflow-hidden pb-1 font-[family-name:var(--font-display)] text-[2.4rem] font-semibold leading-none tracking-tight",
                            active
                              ? "text-[var(--accent)]"
                              : "text-[var(--foreground)]",
                          )}
                        >
                          {[...link.label].map((char, ci) => (
                            <motion.span
                              key={ci}
                              className="inline-block"
                              initial={{ y: "110%" }}
                              animate={{
                                y: 0,
                                transition: {
                                  delay: 0.1 + i * 0.07 + ci * 0.018,
                                  duration: 0.7,
                                  ease: EASE,
                                },
                              }}
                              exit={{
                                y: "-110%",
                                transition: {
                                  duration: 0.28,
                                  delay: ci * 0.01,
                                  ease: [0.65, 0, 0.35, 1],
                                },
                              }}
                            >
                              {char}
                            </motion.span>
                          ))}
                        </span>
                        {active && (
                          <span
                            aria-hidden="true"
                            className="ml-auto h-2 w-2 rounded-full bg-[var(--accent)]"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { delay: 0.4, duration: 0.6, ease: EASE },
                }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                className="mt-10 flex flex-col gap-5"
              >
                <MiniPlayer />
                <Link
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className="flex h-12 items-center justify-between rounded-full bg-[var(--foreground)] pl-6 pr-1.5 text-sm font-medium text-white"
                >
                  Hubungi Saya
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.14]">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <LocalTime />
                  <ul className="flex gap-4 text-[13px] text-[var(--muted)]">
                    {socials.map((social) => (
                      <li key={social.label}>
                        <a
                          href={social.href}
                          target={
                            social.href.startsWith("http")
                              ? "_blank"
                              : undefined
                          }
                          rel="noreferrer"
                          className="transition-colors hover:text-[var(--foreground)]"
                        >
                          {social.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

/** Phones: the site music lives in the header instead of a floating pill over the content. */
function NavMusicButton() {
  const { ready, playing, track, toggle } = useMusicPlayer();
  if (!ready) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={
        playing
          ? `Jeda ${track.title}`
          : `Putar ${track.title} oleh ${track.artist}`
      }
      className="grid h-11 w-11 place-items-center"
    >
      <span className="relative block h-8 w-8">
        <img
          src={trackThumbnail(track)}
          alt=""
          aria-hidden="true"
          className={cn(
            "h-full w-full rounded-full object-cover shadow-[0_4px_12px_-4px_rgba(0,0,0,0.45)] ring-2 ring-white",
            playing && "animate-[spin_8s_linear_infinite]",
          )}
        />
        {!playing && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-black/35">
            <Play className="ml-px h-3 w-3 fill-white text-white" />
          </span>
        )}
      </span>
    </button>
  );
}

/** Full controls inside the phone menu. */
function MiniPlayer() {
  const { ready, playing, track, toggle, next, prev } = useMusicPlayer();
  if (!ready) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-white/70 p-2.5">
      <img
        src={trackThumbnail(track)}
        alt=""
        aria-hidden="true"
        className={cn(
          "h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white",
          playing && "animate-[spin_8s_linear_infinite]",
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--foreground)]">
          {track.title}
        </p>
        <p className="truncate text-xs text-[var(--muted)]">{track.artist}</p>
      </div>
      <button
        type="button"
        onClick={prev}
        aria-label="Lagu sebelumnya"
        className="grid h-10 w-10 shrink-0 place-items-center text-[var(--muted)]"
      >
        <SkipBack className="h-4 w-4 fill-current" />
      </button>
      <button
        type="button"
        onClick={toggle}
        aria-label={
          playing
            ? `Jeda ${track.title}`
            : `Putar ${track.title} oleh ${track.artist}`
        }
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--foreground)] text-white"
      >
        {playing ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        )}
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Lagu berikutnya"
        className="grid h-10 w-10 shrink-0 place-items-center text-[var(--muted)]"
      >
        <SkipForward className="h-4 w-4 fill-current" />
      </button>
    </div>
  );
}
