"use client";

import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "framer-motion";
import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  Fragment,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { LuckySlot } from "./LuckySlot";
import { GlowOrb } from "@/components/shared/GlowOrb";
import { PageNav } from "@/components/shared/PageNav";
import { projects } from "@/data/projects";
import { usePrefersReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";
import { FILTERS, bentoLayout, matchesQuery } from "./data";
import { ProjectCard } from "./ProjectCard";
import { ProjectDetail } from "./ProjectDetail";
import {
  closeProjectParam,
  getSearch,
  getServerSearch,
  notifyUrlChange,
  pushProjectParam,
  subscribeUrl,
} from "./url";

const EASE = [0.16, 1, 0.3, 1] as const;

// `start` numbers the words across both lines so their reveal staggers in reading order
const HEADLINE = [
  { words: ["Karya", "pilihan,"], accent: false, start: 0 },
  { words: ["dari", "ide", "sampai", "rilis."], accent: true, start: 2 },
];

/** Forwards Next.js navigations (e.g. the navbar link) to the URL store; Suspense keeps the page prerenderable. */
function UrlWatcher() {
  const params = useSearchParams();
  useEffect(() => {
    notifyUrlChange();
  }, [params]);
  return null;
}

export function ProjectsGallery() {
  const reducedMotion = usePrefersReducedMotion();
  const [filterId, setFilterId] = useState("all");
  const [query, setQuery] = useState("");

  const search = useSyncExternalStore(subscribeUrl, getSearch, getServerSearch);
  const openSlug = new URLSearchParams(search).get("p");
  const openProject = projects.find((p) => p.slug === openSlug) ?? null;

  const filter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
  const visible = useMemo(
    () => projects.filter((p) => filter.match(p) && matchesQuery(p, query)),
    [filter, query],
  );
  const slots = bentoLayout(visible.length);

  // after a panel closes, hand focus back to the card it grew out of
  const lastOpened = useRef<string | null>(null);
  useEffect(() => {
    if (openProject) {
      lastOpened.current = openProject.slug;
      return;
    }
    const slug = lastOpened.current;
    lastOpened.current = null;
    if (!slug) return;
    // the card stays hidden while the panel leads the shared layout; it's shown again a frame later
    const id = window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[data-project-card="${slug}"]`)
        ?.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(id);
  }, [openProject]);

  const resetFilters = () => {
    setFilterId("all");
    setQuery("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <section className="relative overflow-hidden px-6 pb-16 pt-24 sm:px-10 sm:pb-20 sm:pt-32">
          <Suspense fallback={null}>
            <UrlWatcher />
          </Suspense>
          <GlowOrb
            className="-right-40 -top-48 h-[560px] w-[560px] opacity-60"
            color="rgba(0,113,227,0.22)"
          />
          <GlowOrb
            className="-left-48 top-[28rem] h-[480px] w-[480px] opacity-50"
            color="rgba(191,90,242,0.18)"
          />

          <div className="relative mx-auto max-w-6xl">
            <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
              <div className="max-w-3xl shrink-0">
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: EASE }}
                  className="text-xs uppercase tracking-[0.35em] text-[var(--accent)]"
                >
                  Proyek
                </motion.p>
                {/* each word rises out from behind a mask */}
                <h1 className="mt-4 font-[family-name:var(--font-display)] text-[2.5rem] font-semibold leading-[1.04] tracking-tight text-[var(--foreground)] sm:mt-5 sm:text-6xl">
                  {HEADLINE.map((line) => (
                    <span
                      key={line.words.join(" ")}
                      className="block text-balance"
                    >
                      {line.words.map((word, i) => (
                        <Fragment key={word}>
                          {i > 0 && " "}
                          <span className="inline-block overflow-hidden pb-[0.1em] align-top">
                            <motion.span
                              initial={{ y: "110%" }}
                              animate={{ y: 0 }}
                              transition={{
                                delay: 0.1 + (line.start + i) * 0.06,
                                duration: 0.9,
                                ease: EASE,
                              }}
                              className={cn(
                                "inline-block",
                                line.accent && "text-[var(--accent)]",
                              )}
                            >
                              {word}
                            </motion.span>
                          </span>
                        </Fragment>
                      ))}
                    </span>
                  ))}
                </h1>
              </div>
              {/* beside the headline on desktop, under it on phones */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.7, ease: EASE }}
                className="max-w-md lg:pb-2"
              >
                <p className="text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                  Aplikasi iOS, website, dan eksperimen 3D. Setiap cuplikan
                  direkam langsung dari aplikasinya.
                </p>
                <p className="mt-3 text-sm tabular-nums text-[var(--muted)]/80">
                  {String(projects.length).padStart(2, "0")} proyek
                </p>
              </motion.div>
            </header>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.7, ease: EASE }}
              className="mt-8 flex flex-col gap-3 sm:mt-12 lg:flex-row lg:items-center lg:justify-between"
            >
              {/* segmented control; on phones it scrolls sideways from edge to edge */}
              <div className="-mx-6 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
                <div className="flex w-max gap-1 rounded-full bg-[var(--surface)] p-1">
                  {FILTERS.map((f) => {
                    const count = projects.filter(f.match).length;
                    if (count === 0) return null;
                    const active = f.id === filterId;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterId(f.id)}
                        aria-pressed={active}
                        className={cn(
                          "relative h-9 whitespace-nowrap rounded-full px-4 text-sm transition-colors duration-300",
                          active
                            ? "text-[var(--foreground)]"
                            : "text-[var(--muted)] hover:text-[var(--foreground)]",
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="project-filter"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 36,
                            }}
                            className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_-3px_rgba(0,0,0,0.18)]"
                          />
                        )}
                        <span className="relative">
                          {f.label}{" "}
                          <span className="text-[var(--muted)]/70">
                            {count}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex h-11 w-full items-center gap-2.5 rounded-full border border-[var(--border)] bg-white/80 px-4 backdrop-blur transition-shadow focus-within:border-[var(--accent)]/40 focus-within:shadow-[0_0_0_4px_rgba(0,113,227,0.12)] lg:w-72">
                <Search
                  className="h-4 w-4 shrink-0 text-[var(--muted)]"
                  aria-hidden="true"
                />
                <span className="sr-only">Cari proyek</span>
                {/* 16px on phones: iOS zooms into any smaller input on focus */}
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQuery("");
                  }}
                  enterKeyHint="search"
                  placeholder="Cari proyek atau teknologi"
                  className="min-w-0 flex-1 bg-transparent text-base text-[var(--foreground)] outline-none placeholder:text-[var(--muted)]/70 sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Hapus pencarian"
                    className="-mr-1.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>
            </motion.div>

            <p className="sr-only" aria-live="polite">
              {visible.length} proyek ditampilkan
            </p>

            <ul className="relative mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-flow-row-dense lg:grid-cols-12">
              <AnimatePresence mode="popLayout">
                {visible.map((project, i) => (
                  <motion.li
                    key={project.slug}
                    className={slots[i].className}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    exit={{
                      opacity: 0,
                      scale: 0.96,
                      transition: { duration: 0.25 },
                    }}
                    transition={{
                      duration: 0.8,
                      delay: (i % 3) * 0.08,
                      ease: EASE,
                    }}
                  >
                    <ProjectCard
                      project={project}
                      featured={slots[i].featured}
                      tall={slots[i].tall}
                      reducedMotion={reducedMotion}
                      suspended={openProject !== null}
                      onOpen={pushProjectParam}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <AnimatePresence>
              {visible.length === 0 && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-[28px] border border-dashed border-black/10 px-6 py-16 text-center"
                >
                  <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--foreground)]">
                    Belum ada yang cocok.
                  </p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted)]">
                    {query
                      ? `Tidak ada proyek untuk “${query}”${filter.id !== "all" ? ` di kategori ${filter.label}` : ""}.`
                      : `Belum ada proyek di kategori ${filter.label}.`}
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-6 rounded-full bg-[var(--foreground)] px-5 py-2.5 text-sm text-white transition-opacity hover:opacity-85"
                  >
                    Tampilkan semua proyek
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <LuckySlot />

            <PageNav href="/contact" label="Kontak" />
          </div>
        </section>

        <AnimatePresence>
          {openProject && (
            <ProjectDetail
              key={openProject.slug}
              project={openProject}
              reducedMotion={reducedMotion}
              onClose={closeProjectParam}
            />
          )}
        </AnimatePresence>
      </LayoutGroup>
    </MotionConfig>
  );
}
