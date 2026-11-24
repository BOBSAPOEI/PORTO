import { cn } from "@/lib/utils";

interface GlowOrbProps {
  className?: string;
  color?: string;
}

/** Same rgba colour at a fraction of its alpha. */
function fade(color: string, factor: number) {
  return color.replace(/([\d.]+)\)$/, (_, alpha: string) => `${(Number(alpha) * factor).toFixed(3)})`);
}

export function GlowOrb({ className, color = "rgba(0,113,227,0.35)" }: GlowOrbProps) {
  return (
    <div
      className={cn("glow-orb", className)}
      style={{
        // eased falloff all the way to the box edge: soft enough that no blur filter is needed
        background: `radial-gradient(closest-side, ${color}, ${fade(color, 0.3)} 55%, transparent)`,
      }}
    />
  );
}
