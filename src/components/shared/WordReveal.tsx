"use client";

import { motion, type Variants } from "framer-motion";
import { Fragment, isValidElement, type ReactNode } from "react";

const isBreak = (w: unknown) => isValidElement(w) && w.type === "br";

interface WordRevealProps {
  words: (string | ReactNode)[];
  delayStart?: number;
  className?: string;
  as?: "h1" | "h2" | "div";
}

const container: Variants = {
  hidden: {},
  visible: (delayStart: number) => ({
    transition: { staggerChildren: 0.09, delayChildren: delayStart },
  }),
};

const word: Variants = {
  hidden: { opacity: 0, y: 28, rotateX: -40 },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

export function WordReveal({ words, delayStart = 0, className, as = "h1" }: WordRevealProps) {
  const Component = motion[as];

  return (
    <Component
      initial="hidden"
      animate="visible"
      custom={delayStart}
      variants={container}
      style={{ perspective: 400 }}
      className={className}
    >
      {words.map((w, i) => {
        if (isBreak(w)) return <br key={i} />;
        const next = words[i + 1];
        // a space inside an inline-block collapses, so the gap between words lives outside it
        const gap = next !== undefined && !isBreak(next);
        return (
          <Fragment key={i}>
            <motion.span
              variants={word}
              className="inline-block"
              style={{ transformOrigin: "50% 100%" }}
            >
              {typeof w === "string" ? w.trim() : w}
            </motion.span>
            {gap && " "}
          </Fragment>
        );
      })}
    </Component>
  );
}
