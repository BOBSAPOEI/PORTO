import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const PREFIX = "arcade:";

function read(key: string) {
  try {
    return Number(localStorage.getItem(PREFIX + key)) || 0;
  } catch {
    return 0;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/**
 * A personal best kept in this browser. `submit` stores the score when it beats the old one and
 * returns whether it did. With `lowerIsBetter` (fewest moves) a smaller score wins.
 */
export function useHighScore(key: string, lowerIsBetter = false) {
  const best = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => 0,
  );

  const submit = useCallback(
    (score: number) => {
      if (score <= 0) return false;
      const current = read(key);
      const better =
        current === 0 || (lowerIsBetter ? score < current : score > current);
      if (!better) return false;
      try {
        localStorage.setItem(PREFIX + key, String(score));
      } catch {
        // storage blocked: the best just isn't remembered
      }
      listeners.forEach((l) => l());
      return true;
    },
    [key, lowerIsBetter],
  );

  return [best, submit] as const;
}
