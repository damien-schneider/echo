import { cn } from "@ctrl-ui/react/lib/cn";
import { useId } from "react";
import {
  columnPath,
  DOTS,
  HEIGHT,
  matrixPath,
  PITCH,
  REACH,
} from "@/features/playback/dots/dot-matrix";
import { barLevels } from "@/features/playback/waveform/bar-levels";
import { useElementWidth } from "@/hooks/use-element-width";

const levelsPath = (levels: readonly number[], columns: number) =>
  barLevels(levels, columns)
    .map((level, column) => columnPath(column, Math.round(level * REACH)))
    .join("");

const columnAt = (fraction: number, columns: number) =>
  Math.min(columns - 1, Math.floor(fraction * columns));

interface DotWaveformProps {
  /** Where the pointer aims (0–1); null when it is away. */
  hoveredAt?: number | null;
  /** Slice loudness at any resolution; nothing while it is read or when it can't be, as a flat line would read as silence. */
  levels: readonly number[] | null | undefined;
  /** Share of the recording that is lit (0–1). */
  progress: number;
}

/** A recording as a dot-matrix display: as many columns as fit, lit up to the playhead. */
export function DotWaveform({
  hoveredAt = null,
  levels,
  progress,
}: DotWaveformProps) {
  const litClip = useId();
  const { measure, width } = useElementWidth<SVGSVGElement>();
  const columns = Math.floor(width / PITCH);
  const path = levels ? levelsPath(levels, columns) : undefined;
  const isUnderway = progress > 0 && progress < 1;
  return (
    <svg
      aria-hidden="true"
      className="block w-full"
      height={HEIGHT}
      ref={measure}
    >
      <clipPath id={litClip}>
        <rect height={HEIGHT} width={Math.round(progress * columns) * PITCH} />
      </clipPath>
      <path className={cn(DOTS, "stroke-e-fill-2")} d={matrixPath(columns)} />
      <path className={cn(DOTS, "stroke-e-fg-4")} d={path} />
      <path
        className={cn(DOTS, "stroke-e-lit")}
        clipPath={`url(#${litClip})`}
        d={path}
      />
      {hoveredAt === null ? null : (
        <path
          className={cn(DOTS, "stroke-e-fg-3")}
          d={columnPath(columnAt(hoveredAt, columns), REACH)}
        />
      )}
      {isUnderway ? (
        <path
          className={cn(
            DOTS,
            "stroke-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          )}
          d={columnPath(columnAt(progress, columns), REACH)}
        />
      ) : null}
    </svg>
  );
}
