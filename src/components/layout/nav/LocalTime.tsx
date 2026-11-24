"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const format = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}

// "16.42" in id-ID; the string only changes once a minute, so React only re-renders then
const now = () => format.format(new Date()).replace(/\D/g, "");

/** Jakarta time with a blinking colon, rendered after hydration so server and client agree. */
export function LocalTime({ className }: { className?: string }) {
  const digits = useSyncExternalStore(subscribe, now, () => "");

  return (
    <span
      className={cn(
        "whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]",
        className,
      )}
    >
      Jakarta{" "}
      <span className="tabular-nums text-[var(--foreground)]">
        {digits ? (
          <>
            {digits.slice(0, 2)}
            <span className="animate-[blink_1.2s_steps(1)_infinite]">:</span>
            {digits.slice(2, 4)}
          </>
        ) : (
          "--:--"
        )}
      </span>
    </span>
  );
}
