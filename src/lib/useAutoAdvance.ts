import { useEffect, useRef } from "react";

/**
 * Calls `onAdvance` every `intervalMs` while `active` is true. The timer
 * restarts whenever `index` changes, so a manual change gives the customer a
 * full interval before the next automatic one. Does nothing for visitors who
 * ask their device to reduce motion.
 */
export function useAutoAdvance({
  active,
  index,
  intervalMs,
  onAdvance,
}: {
  active: boolean;
  index: number;
  intervalMs: number;
  onAdvance: () => void;
}) {
  const latest = useRef(onAdvance);
  latest.current = onAdvance;

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => latest.current(), intervalMs);
    return () => window.clearTimeout(id);
  }, [active, index, intervalMs]);
}

/** Small per-product offset so cards in a grid do not all flip at the same moment. */
export function staggerMs(seed: string, base = 2200) {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) sum += seed.charCodeAt(i);
  return base + (sum % 6) * 100;
}
