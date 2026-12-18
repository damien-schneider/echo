import { useEffect, useState } from "react";

interface ProgressiveCountOptions {
  intervalMs: number;
  // False resets to zero; the next activation counts from the start.
  isActive: boolean;
  // False holds the current count, so a paused demo keeps its frame.
  isPlaying: boolean;
  total: number;
}

// Reveals items one at a time, like words arriving from the speech model.
export function useProgressiveCount({
  intervalMs,
  isActive,
  isPlaying,
  total,
}: ProgressiveCountOptions) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isActive) {
      setCount(0);
    }
  }, [isActive]);

  useEffect(() => {
    if (!(isActive && isPlaying)) {
      return;
    }
    const timer = window.setInterval(
      () => setCount((value) => Math.min(total, value + 1)),
      intervalMs
    );
    return () => window.clearInterval(timer);
  }, [intervalMs, isActive, isPlaying, total]);

  return count;
}
