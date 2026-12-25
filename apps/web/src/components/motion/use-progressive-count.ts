import { useEffect, useState } from "react";

interface ProgressiveCountOptions {
  intervalMs: number;
  // False resets to zero; the next activation counts from the start.
  isActive: boolean;
  // False holds the current count, so a paused demo keeps its frame.
  isPlaying: boolean;
  total: number;
}

export function useProgressiveCount({
  intervalMs,
  isActive,
  isPlaying,
  total,
}: ProgressiveCountOptions) {
  const [count, setCount] = useState(0);
  if (!isActive && count !== 0) {
    setCount(0);
  }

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
