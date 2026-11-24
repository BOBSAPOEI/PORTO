import { cn } from "@/lib/utils";

const ROLL =
  "inline-block transition-transform duration-[450ms] ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-y-full group-focus-visible:-translate-y-full";

/**
 * Letters roll up and an identical row rolls in from below, one letter after another, while the
 * nearest `group` is hovered or keyboard-focused. Screen readers get the plain text.
 */
export function RollText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="relative inline-flex overflow-hidden">
        {[...text].map((char, i) => {
          const glyph = char === " " ? "\u00A0" : char;
          const delay = { transitionDelay: `${i * 22}ms` };
          return (
            <span key={i} className="relative inline-block">
              <span className={ROLL} style={delay}>
                {glyph}
              </span>
              <span
                className={cn("absolute left-0 top-full", ROLL)}
                style={delay}
              >
                {glyph}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
