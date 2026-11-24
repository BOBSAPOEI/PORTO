import type { Project } from "@/types";

export function projectMedia(slug: string) {
  const base = `/videos/projects/${slug}`;
  return {
    poster: `${base}-poster.jpg`,
    /** 720p cut used for the card previews */
    preview: `${base}-720.mp4`,
    detail: `${base}-1080.mp4`,
    full4k: `${base}-2160.mp4`,
    /** narrated walkthrough, with sound */
    explainer: `${base}-explainer.mp4`,
    explainerPoster: `${base}-explainer.jpg`,
  };
}

export interface ProjectFilter {
  id: string;
  label: string;
  match: (project: Project) => boolean;
}

export const FILTERS: ProjectFilter[] = [
  { id: "all", label: "Semua", match: () => true },
  { id: "web", label: "Website", match: (p) => p.kind === "web" },
  { id: "ios", label: "Aplikasi iOS", match: (p) => /ios/i.test(p.category) },
  { id: "3d", label: "3D Interaktif", match: (p) => /3d/i.test(p.category) },
  {
    id: "landing",
    label: "Landing Page",
    match: (p) => /landing/i.test(p.category),
  },
  {
    id: "commerce",
    label: "E-commerce",
    match: (p) => /commerce/i.test(p.category),
  },
];

export function matchesQuery(project: Project, query: string) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = [
    project.title,
    project.category,
    project.description,
    ...project.tech,
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export interface BentoSlot {
  /** Placement classes for the 12-column desktop grid (and the 2-column tablet grid). */
  className: string;
  /** Large tile: shows the description and tech list. */
  featured: boolean;
  /** Spans two rows on desktop, so its media grows to fill the height. */
  tall: boolean;
}

const slot = (className: string, featured = false): BentoSlot => ({
  className,
  featured,
  tall: className.includes("row-span-2"),
});

// One block per run of up to five cards; every other block is mirrored so the tall tile alternates sides.
const BLOCKS: Record<number, (mirrored: boolean) => BentoSlot[]> = {
  1: () => [slot("sm:col-span-2 lg:col-span-8 lg:col-start-3", true)],
  2: (m) =>
    m
      ? [slot("lg:col-span-5"), slot("lg:col-span-7", true)]
      : [slot("lg:col-span-7", true), slot("lg:col-span-5")],
  3: (m) =>
    m
      ? [
          slot(
            "sm:col-span-2 lg:col-span-7 lg:col-start-6 lg:row-span-2",
            true,
          ),
          slot("lg:col-span-5 lg:col-start-1"),
          slot("lg:col-span-5 lg:col-start-1"),
        ]
      : [
          slot("sm:col-span-2 lg:col-span-7 lg:row-span-2", true),
          slot("lg:col-span-5"),
          slot("lg:col-span-5"),
        ],
  4: () => [
    slot("lg:col-span-6"),
    slot("lg:col-span-6"),
    slot("lg:col-span-6"),
    slot("lg:col-span-6"),
  ],
  5: (m) => [...BLOCKS[3](m), slot("lg:col-span-6"), slot("lg:col-span-6")],
};

/** Bento placement for `count` cards: a tall feature beside two stacked tiles, then a pair. */
export function bentoLayout(count: number): BentoSlot[] {
  const slots: BentoSlot[] = [];
  for (let start = 0; start < count; start += 5) {
    const size = Math.min(5, count - start);
    slots.push(...BLOCKS[size]((start / 5) % 2 === 1));
  }
  return slots;
}
