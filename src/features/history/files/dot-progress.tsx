import { useId } from "react";
import { cn } from "@/lib/utils";

interface DotProgressProps {
  className?: string;
  label: string;
  /** 0–1, or null when the amount done is unknown. */
  value: number | null;
}

/** Glowing line up to a lit head, dotted track after it. */
export function DotProgress({ value, label, className }: DotProgressProps) {
  const dotsId = useId();
  const percent = value === null ? 0 : Math.min(1, Math.max(0, value)) * 100;
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={value === null ? undefined : Math.round(percent)}
      className={cn("h-1.5 w-full", className)}
      role="progressbar"
    >
      <svg
        aria-hidden="true"
        className="block size-full overflow-visible"
        height={6}
      >
        <defs>
          <pattern
            height={6}
            id={dotsId}
            patternUnits="userSpaceOnUse"
            width={7.3}
          >
            <circle className="fill-e-fill-3" cx={1.2} cy={3} r={1.2} />
          </pattern>
        </defs>
        <rect
          fill={`url(#${dotsId})`}
          height={6}
          width={`${100 - percent}%`}
          x={`${percent}%`}
        />
        <rect
          className="fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          height={1.5}
          rx={0.75}
          width={`${percent}%`}
          y={2.25}
        />
        <circle
          className={cn(
            "fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]",
            value === null && "animate-pulse"
          )}
          cx={`${percent}%`}
          cy={3}
          r={3}
        />
      </svg>
    </div>
  );
}
