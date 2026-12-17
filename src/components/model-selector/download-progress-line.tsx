import { useId } from "react";

interface DownloadProgressLineProps {
  /** What is downloading, for the progress bar's name. */
  label: string;
  /** 0–100. */
  percentage: number;
}

/** progress.js: a lit line up to a glowing head, then a dotted track. */
export function DownloadProgressLine({
  label,
  percentage,
}: DownloadProgressLineProps) {
  const id = useId();
  const done = Math.min(100, Math.max(0, percentage));
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(done)}
      className="h-1.5 w-full"
      role="progressbar"
    >
      <svg aria-hidden="true" className="h-1.5 w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-done`}>
            <stop className="[stop-color:var(--e-haze-3)]" offset="0" />
            <stop className="[stop-color:var(--e-lit)]" offset="1" />
          </linearGradient>
          <pattern
            height="6"
            id={`${id}-track`}
            patternUnits="userSpaceOnUse"
            width="7.3"
          >
            <circle className="fill-e-fill-3" cx="1.2" cy="3" r="1.2" />
          </pattern>
        </defs>
        <rect
          fill={`url(#${id}-track)`}
          height="6"
          width={`${100 - done}%`}
          x={`${done}%`}
        />
        <rect
          className="drop-shadow-[0_0_4px_var(--e-glow-3)]"
          fill={`url(#${id}-done)`}
          height="1.5"
          width={`${done}%`}
          y="2.25"
        />
        <circle
          className="fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          cx={`${done}%`}
          cy="3"
          r="3"
        />
      </svg>
    </div>
  );
}
