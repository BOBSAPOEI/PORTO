"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Pause, Play, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { MouseEvent } from "react";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";
import { projectMedia } from "./data";

const WIDE_QUERY = "(min-width: 640px)";
const EASE = [0.16, 1, 0.3, 1] as const;

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const isWide = () => window.matchMedia(WIDE_QUERY).matches;

/** 4K only where it shows (a big, dense screen) and the visitor hasn't asked to save data. */
function pickVideo(media: ReturnType<typeof projectMedia>) {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  const bigScreen = window.innerWidth * window.devicePixelRatio >= 2200;
  return bigScreen && !connection?.saveData ? media.full4k : media.detail;
}

/** Content that follows the morph in, and leaves quickly so the panel can shrink back. */
const reveal = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { delay, duration: 0.6, ease: EASE },
  },
  exit: { opacity: 0, transition: { duration: 0.12 } },
});

interface ProjectDetailProps {
  project: Project;
  reducedMotion: boolean;
  onClose: () => void;
}

export function ProjectDetail({
  project,
  reducedMotion,
  onClose,
}: ProjectDetailProps) {
  const { slug } = project;
  const media = projectMedia(slug);
  const wide = useSyncExternalStore(subscribeWide, isWide, () => true);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState(() => pickVideo(media));
  // the full-size video only starts loading once the card has finished growing into the panel
  const [settled, setSettled] = useState(false);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [showVideo, setShowVideo] = useState(false);
  // the narrated explainer takes over the media frame, with sound, until it ends or is dismissed
  const [explaining, setExplaining] = useState(false);
  const explainerRef = useRef<HTMLVideoElement>(null);

  const startExplainer = () => {
    videoRef.current?.pause();
    setExplaining(true);
  };
  const stopExplainer = () => {
    setExplaining(false);
    if (playing) videoRef.current?.play().catch(() => {});
  };

  // freeze the page underneath; Escape closes; Tab stays inside the panel
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (explainerRef.current) setExplaining(false);
        else onClose();
        return;
      }
      const dialog = dialogRef.current;
      if (e.key !== "Tab" || !dialog) return;
      const focusables = [
        ...dialog.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        ),
      ];
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    // keyboard / mouse users land on the close button; on touch screens a programmatic focus only
    // paints a stray ring, so the dialog itself takes focus there (screen readers still enter it)
    if (window.matchMedia("(pointer: coarse)").matches)
      dialogRef.current?.focus({ preventScroll: true });
    else closeRef.current?.focus({ preventScroll: true });
    // deep links open without a morph, which never reports completion
    const id = window.setTimeout(() => setSettled(true), 700);
    return () => window.clearTimeout(id);
  }, []);

  // stop the download of each video element this panel created once it's really gone
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      window.setTimeout(() => {
        if (!video || video.isConnected) return;
        video.pause();
        video.removeAttribute("src");
        video.load();
      }, 0);
    };
  }, [src, settled]);

  // browsers pause muted autoplay while the tab is hidden; resume it, but never one the visitor paused
  useEffect(() => {
    const resume = () => {
      if (document.visibilityState === "visible" && playing && !explaining)
        videoRef.current?.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", resume);
    return () => document.removeEventListener("visibilitychange", resume);
  }, [playing, explaining]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  const closeOnBackdrop = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="fixed inset-0 z-[70] bg-[rgba(245,245,247,0.78)] backdrop-blur-2xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.35 } }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
      />

      <motion.div
        ref={dialogRef}
        layoutScroll
        role="dialog"
        aria-modal="true"
        aria-labelledby={`project-title-${slug}`}
        tabIndex={-1}
        onClick={closeOnBackdrop}
        className="fixed inset-0 z-[71] overflow-y-auto overscroll-contain outline-none"
      >
        <div
          onClick={closeOnBackdrop}
          className="flex min-h-full justify-center sm:items-start sm:px-6 sm:py-[7vh]"
        >
          <motion.article
            layoutId={`card-${slug}`}
            layoutCrossfade={false}
            onLayoutAnimationComplete={() => setSettled(true)}
            style={{ borderRadius: wide ? 32 : 0 }}
            className="relative w-full max-w-5xl bg-white sm:p-2 sm:shadow-[0_50px_120px_-40px_rgba(15,23,42,0.45)]"
          >
            <motion.div
              layoutId={`media-${slug}`}
              layoutCrossfade={false}
              style={{ borderRadius: wide ? 24 : 0 }}
              className="relative aspect-video w-full overflow-hidden bg-[#e6e6eb]"
            >
              <img
                src={media.poster}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
              {settled && (
                <video
                  ref={videoRef}
                  key={src}
                  src={src}
                  autoPlay={playing}
                  muted
                  loop
                  playsInline
                  preload="auto"
                  aria-label={`Cuplikan ${project.title}`}
                  onPlaying={() => setShowVideo(true)}
                  onError={() => src !== media.detail && setSrc(media.detail)}
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
                    showVideo ? "opacity-100" : "opacity-0",
                  )}
                />
              )}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{
                  opacity: explaining ? 0 : 1,
                  transition: { delay: explaining ? 0 : 0.35, duration: 0.4 },
                }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                inert={explaining}
                className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 sm:inset-x-4 sm:bottom-4"
              >
                <button
                  type="button"
                  onClick={startExplainer}
                  className="group/explain inline-flex h-10 items-center gap-2.5 rounded-full bg-white/90 pl-1.5 pr-4 text-sm font-medium text-[var(--foreground)] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors hover:bg-white"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--foreground)] text-white transition-transform duration-300 group-hover/explain:scale-110">
                    <Play className="ml-px h-3 w-3 fill-current" />
                  </span>
                  Tonton penjelasan
                  <Volume2
                    className="h-3.5 w-3.5 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                </button>
                <span className="ml-auto hidden rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-medium tracking-[0.2em] text-white backdrop-blur-md sm:inline">
                  {src === media.full4k ? "4K" : "HD"}
                </span>
                <button
                  type="button"
                  onClick={togglePlayback}
                  aria-label={playing ? "Jeda video" : "Putar video"}
                  className="grid h-10 w-10 place-items-center rounded-full bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-black/55"
                >
                  {playing ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>
              </motion.div>

              <AnimatePresence>
                {explaining && (
                  <motion.div
                    key="explainer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { duration: 0.35 } }}
                    exit={{ opacity: 0, transition: { duration: 0.25 } }}
                    className="absolute inset-0 bg-black"
                  >
                    <video
                      ref={explainerRef}
                      src={media.explainer}
                      poster={media.explainerPoster}
                      autoPlay
                      controls
                      playsInline
                      preload="auto"
                      aria-label={`Video penjelasan ${project.title}`}
                      onEnded={stopExplainer}
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={stopExplainer}
                      aria-label="Tutup video penjelasan"
                      className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65 sm:left-4 sm:top-4"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            <div className="grid gap-10 px-6 pb-14 pt-7 sm:px-8 sm:pb-10 sm:pt-9 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16">
              <div>
                <motion.p
                  layoutId={`category-${slug}`}
                  layoutCrossfade={false}
                  className="text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]"
                >
                  {project.category}
                </motion.p>
                <motion.h2
                  layoutId={`title-${slug}`}
                  layoutCrossfade={false}
                  id={`project-title-${slug}`}
                  className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-[var(--foreground)] sm:text-5xl"
                >
                  {project.title}
                </motion.h2>
                <motion.p
                  {...reveal(0.15)}
                  className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-[17px]"
                >
                  {project.description}
                </motion.p>
              </div>

              <motion.aside
                {...reveal(0.25)}
                className="flex flex-col gap-8 lg:pt-1"
              >
                <div>
                  <h3 className="text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
                    Teknologi
                  </h3>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {project.tech.map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--foreground)]"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
                {(project.liveUrl || project.repoUrl) && (
                  <div className="flex flex-col gap-2.5">
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-strong)]"
                      >
                        Kunjungi situs
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[var(--border)] px-6 text-sm font-medium text-[var(--foreground)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        Kode sumber
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                )}
              </motion.aside>
            </div>
          </motion.article>
        </div>

        <motion.button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup detail proyek"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{
            opacity: 1,
            scale: 1,
            transition: { delay: 0.2, duration: 0.35, ease: EASE },
          }}
          exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
          className="fixed right-4 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[72] grid h-11 w-11 place-items-center rounded-full bg-white/85 text-[var(--foreground)] shadow-[0_8px_24px_-10px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-colors hover:bg-white sm:right-6 sm:top-6"
        >
          <X className="h-5 w-5" />
        </motion.button>
      </motion.div>
    </>
  );
}
