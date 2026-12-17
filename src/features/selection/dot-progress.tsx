import { cn } from "@/lib/utils";

interface DotProgressProps {
  className?: string;
  label: string;
  /** 0–100; omit for work with no known end (verifying). */
  percentage?: number;
}

/** Thin lit line with a glowing head over a dotted track (design progress.js). */
export function DotProgress({
  className,
  label,
  percentage,
}: DotProgressProps) {
  const done = Math.min(100, Math.max(0, percentage ?? 100));
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={percentage === undefined ? undefined : Math.round(done)}
      className={cn("h-1.5 w-full", className)}
      role="progressbar"
    >
      <svg
        aria-hidden="true"
        className={cn(
          "h-full w-full overflow-visible",
          percentage === undefined && "animate-pulse"
        )}
      >
        <line
          className="stroke-e-fill-3"
          strokeDasharray="0 7.3"
          strokeLinecap="round"
          strokeWidth={2.4}
          x1={`${done}%`}
          x2="100%"
          y1="50%"
          y2="50%"
        />
        <line
          className="stroke-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          strokeWidth={1.5}
          x1="0"
          x2={`${done}%`}
          y1="50%"
          y2="50%"
        />
        <circle
          className="fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          cx={`${done}%`}
          cy="50%"
          r={3}
        />
      </svg>
    </div>
  );
}
