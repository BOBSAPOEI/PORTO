"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";
import { projectMedia } from "./data";

const HOVER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribeHover(onChange: () => void) {
  const query = window.matchMedia(HOVER_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const canHover = () => window.matchMedia(HOVER_QUERY).matches;

interface ProjectCardProps {
  project: Project;
  /** Large bento tile: also shows the description and tech list. */
  featured: boolean;
  /** Two rows tall on desktop: the media stretches to fill the tile. */
  tall: boolean;
  reducedMotion: boolean;
  /** A detail panel covers the grid: stop previews underneath it. */
  suspended: boolean;
  onOpen: (slug: string) => void;
}

export function ProjectCard({
  project,
  featured,
  tall,
  reducedMotion,
  suspended,
  onOpen,
}: ProjectCardProps) {
  const { slug } = project;
  const media = projectMedia(slug);
  const hover = useSyncExternalStore(subscribeHover, canHover, () => false);
  const cardRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  // touch screens have no hover: preview whichever card is mostly on screen
  useEffect(() => {
    const card = cardRef.current;
    if (hover || reducedMotion || !card) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.intersectionRatio >= 0.6),
      { threshold: [0, 0.6, 1] },
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, [hover, reducedMotion]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!active || reducedMotion || suspended) {
      video.pause();
      return;
    }
    // nothing downloads until a card is first previewed
    if (!video.getAttribute("src")) video.src = media.preview;
    video.play().catch(() => {});
  }, [active, reducedMotion, suspended, media.preview]);

  const preview = hover
    ? {
        onPointerEnter: () => setActive(true),
        onPointerLeave: () => setActive(false),
        onFocus: () => setActive(true),
        onBlur: () => setActive(false),
      }
    : {};

  return (
    <motion.button
      ref={cardRef}
      type="button"
      layoutId={`card-${slug}`}
      // no crossfade with the detail panel: whichever side is leading is the only one drawn
      layoutCrossfade={false}
      data-project-card={slug}
      onClick={() => onOpen(slug)}
      aria-label={`${project.title}, ${project.category}. Lihat detail`}
      // inline radius: framer corrects it while the card morphs into the detail panel
      style={{ borderRadius: 28 }}
      className="group flex h-full w-full flex-col bg-[var(--surface)] p-2 text-left transition-[background-color,box-shadow] duration-500 hover:bg-[#efeff3] hover:shadow-[0_30px_60px_-34px_rgba(15,23,42,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      {...preview}
    >
      <motion.div
        layoutId={`media-${slug}`}
        layoutCrossfade={false}
        style={{ borderRadius: 20 }}
        className={cn(
          "relative aspect-video w-full shrink-0 overflow-hidden bg-[#e6e6eb]",
          tall && "lg:aspect-auto lg:min-h-[18rem] lg:flex-1",
        )}
      >
        <img
          src={media.poster}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
        />
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          onPlaying={() => setShowVideo(true)}
          onPause={() => setShowVideo(false)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-[opacity,scale] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]",
            showVideo ? "opacity-100" : "opacity-0",
          )}
        />
      </motion.div>

      <div
        className={cn(
          "flex flex-col px-3 pb-3 pt-4 sm:px-4 sm:pb-4",
          !tall && "flex-1",
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <motion.p
              layoutId={`category-${slug}`}
              layoutCrossfade={false}
              className="text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]"
            >
              {project.category}
            </motion.p>
            <motion.h3
              layoutId={`title-${slug}`}
              layoutCrossfade={false}
              className={cn(
                "mt-1.5 font-[family-name:var(--font-display)] font-semibold tracking-tight text-[var(--foreground)]",
                featured
                  ? "text-2xl sm:text-[2rem] sm:leading-tight"
                  : "text-xl sm:text-2xl",
              )}
            >
              {project.title}
            </motion.h3>
          </div>
          <span
            aria-hidden="true"
            className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[var(--foreground)] shadow-[0_2px_10px_-3px_rgba(0,0,0,0.18)] transition-[background-color,color,rotate] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-45 group-hover:bg-[var(--foreground)] group-hover:text-white"
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>

        {!featured && (
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            {project.description}
          </p>
        )}

        {featured && (
          <>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
              {project.description}
            </p>
            <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
              {project.tech.slice(0, 4).map((tech) => (
                <li
                  key={tech}
                  className="rounded-full bg-white px-3 py-1 text-xs text-[var(--muted)]"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </motion.button>
  );
}
