import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface IslandProgressStyle extends CSSProperties {
  "--echo-progress": string;
}

interface IslandProgressProps {
  className?: string;
  label: string;
  /// 0–100; null runs the bead back and forth until a figure arrives.
  percentage: number | null;
}

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

/// A lit thread up to a glowing head, then the dotted track still to go.
export const IslandProgress = ({
  className,
  label,
  percentage,
}: IslandProgressProps) => {
  const isKnown = percentage !== null;
  const done = isKnown ? clampPercent(percentage) : 0;
  const style: IslandProgressStyle = { "--echo-progress": `${done}%` };
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={isKnown ? Math.round(done) : undefined}
      className={cn("echo-island-progress", className)}
      data-indeterminate={!isKnown}
      role="progressbar"
      style={style}
    >
      <span className="echo-island-progress-track" />
      <span className="echo-island-progress-done" />
      <span className="echo-island-progress-head" />
    </div>
  );
};
