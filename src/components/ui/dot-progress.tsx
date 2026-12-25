import { cn } from "@ctrl-ui/react/lib/cn";
import { useId } from "react";

interface DotProgressProps {
  className?: string;
  label: string;
  /** 0–100; null while the amount is unknown (a short pulsing line). */
  value: number | null;
}

const UNKNOWN_SPAN = 18;

// A nested svg so the dots keep their spacing while the done part grows.
const RemainingDots = ({ done }: { done: number }) => (
  <svg
    aria-hidden="true"
    className="transition-[x,width] duration-(--e-dur-2) ease-(--e-ease-out)"
    overflow="visible"
    width={`${100 - done}%`}
    x={`${done}%`}
  >
    <line
      className="stroke-e-fill-3"
      strokeDasharray="0 7.3"
      strokeLinecap="round"
      strokeWidth="2.4"
      x1="14"
      x2="100%"
      y1="3"
      y2="3"
    />
  </svg>
);

export const DotProgress = ({ className, label, value }: DotProgressProps) => {
  const gradientId = useId();
  const done = Math.min(100, Math.max(0, value ?? UNKNOWN_SPAN));
  return (
    <svg
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={value ?? undefined}
      className={cn("h-1.5 w-full overflow-visible", className)}
      role="progressbar"
    >
      <defs>
        <linearGradient id={gradientId}>
          <stop className="[stop-color:var(--e-haze-3)]" offset="0" />
          <stop className="[stop-color:var(--e-lit)]" offset="1" />
        </linearGradient>
      </defs>
      <rect
        className={cn(
          "transition-[width] duration-(--e-dur-2) ease-(--e-ease-out) [filter:drop-shadow(0_0_4px_var(--e-glow-3))]",
          value === null && "animate-pulse"
        )}
        fill={`url(#${gradientId})`}
        height="1.5"
        width={`${done}%`}
        y="2.25"
      />
      <RemainingDots done={done} />
      <circle
        className="fill-e-lit transition-[cx] duration-(--e-dur-2) ease-(--e-ease-out) [filter:drop-shadow(0_0_4px_var(--e-glow-3))]"
        cx={`${done}%`}
        cy="3"
        r="3"
      />
    </svg>
  );
};
