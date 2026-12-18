import { cn } from "@/lib/utils";

const RING = Array.from({ length: 8 }, (_, step) => {
  const angle = (step / 8) * 2 * Math.PI;
  return {
    cx: (8 + 5.5 * Math.sin(angle)).toFixed(2),
    cy: (8 - 5.5 * Math.cos(angle)).toFixed(2),
    opacity: (step + 1) / 8,
  };
});

interface SpinnerProps {
  className?: string;
  size?: number;
}

/** Eight dots in a ring, the brightest stepping round; decorative, so say what is loading in text. */
export function Spinner({ className, size = 16 }: SpinnerProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "shrink-0 animate-[spin_0.9s_steps(8)_infinite]",
        className
      )}
      fill="currentColor"
      height={size}
      viewBox="0 0 16 16"
      width={size}
    >
      {RING.map((dot) => (
        <circle
          cx={dot.cx}
          cy={dot.cy}
          key={`${dot.cx}-${dot.cy}`}
          opacity={dot.opacity}
          r="1.3"
        />
      ))}
    </svg>
  );
}
