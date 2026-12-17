import { cn } from "@/lib/utils";

const HEIGHT = 24;
const MIN_BAR = 3;

interface RecordingWaveformProps {
  className?: string;
  levels: readonly number[];
  /** 0–1: bars before this point are lit. */
  progress: number;
}

/** Speech bars of a recording (waveform.js), lit up to the playhead. */
export function RecordingWaveform({
  levels,
  progress,
  className,
}: RecordingWaveformProps) {
  const pitch = 100 / Math.max(1, levels.length);
  return (
    <svg
      aria-hidden="true"
      className={cn("h-6 min-w-0", className)}
      preserveAspectRatio="none"
    >
      {levels
        .map((level, position) => ({ level, position }))
        .map((bar) => {
          const height = Math.max(MIN_BAR, bar.level * HEIGHT);
          const played = (bar.position + 0.5) / levels.length < progress;
          return (
            <rect
              className={played ? "fill-e-lit" : "fill-e-fill-3"}
              height={height}
              key={bar.position}
              rx={1.5}
              width={`${pitch * 0.55}%`}
              x={`${bar.position * pitch}%`}
              y={(HEIGHT - height) / 2}
            />
          );
        })}
    </svg>
  );
}
