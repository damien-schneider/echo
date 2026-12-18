import { cn } from "@ctrl-ui/react/lib/cn";
import { useState } from "react";
import {
  barLevels,
  WAVEFORM_SIZES,
  type WaveformSize,
  waveformLayout,
} from "@/features/playback/waveform/waveform-layout";
import { useElementWidth } from "@/hooks/use-element-width";

// A row's bars leave room above and below for its playhead.
const HEAD_ROOM = 6;

interface WaveformProps {
  className?: string;
  /** Slice loudness at any resolution; undefined while it is read (a row of dots), null when unreadable (flat). */
  levels: readonly number[] | null | undefined;
  /** 0–1: bars before this point are lit; 1 is the resting look, all lit. */
  progress: number;
  size: WaveformSize;
}

interface Bar {
  height: number;
  id: string;
  lit: boolean;
  x: number;
}

const Bars = ({
  bars,
  className,
  size,
}: {
  bars: readonly Bar[];
  className?: string;
  size: WaveformSize;
}) => {
  const { bar: width, height } = WAVEFORM_SIZES[size];
  return (
    <g className={className}>
      {bars.map((bar) => (
        <rect
          className={cn(
            "transition-[fill] duration-(--e-dur-1) ease-(--e-ease-out)",
            bar.lit ? "fill-e-lit" : "fill-e-fill-3"
          )}
          height={bar.height}
          key={bar.id}
          rx={width / 2}
          width={width}
          x={bar.x}
          y={(height - bar.height) / 2}
        />
      ))}
    </g>
  );
};

const Playhead = ({ x, height }: { height: number; x: number }) => (
  <rect
    className="fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
    height={height}
    rx={1}
    width={2}
    x={Math.round(x) - 1}
  />
);

interface PlaceOptions {
  /** Px of the playhead. */
  at: number;
  levels: readonly number[];
  size: WaveformSize;
  width: number;
}

// Dots sit where the bars will, so the peaks land without moving anything.
const placeBars = ({ at, levels, size, width }: PlaceOptions) => {
  const { bar, head, height } = WAVEFORM_SIZES[size];
  const { count, offset, pitch } = waveformLayout(width, size);
  const room = head ? height - HEAD_ROOM : height;
  const heights = barLevels(levels, count).map((level) =>
    Math.max(bar, level * room)
  );
  const xs = heights.map((_, slot) => offset + slot * pitch);
  return {
    bars: xs.map((x, slot) => ({
      height: heights[slot] ?? bar,
      id: `bar-${slot}`,
      lit: x + bar / 2 < at,
      x,
    })),
    dots: xs.map((x, slot) => ({
      height: bar,
      id: `dot-${slot}`,
      lit: false,
      x,
    })),
  };
};

/** Recording loudness as rounded bars at the design's fixed pitch; silence draws as dots. */
export function Waveform({ className, levels, progress, size }: WaveformProps) {
  const { measure, width } = useElementWidth<SVGSVGElement>();
  const ready = levels !== undefined;
  // Peaks that arrive after the first paint fade in over the dots; ones already read just show.
  const [fadesIn, setFadesIn] = useState(!ready);
  if (!(ready || fadesIn)) {
    setFadesIn(true);
  }
  const { head, height } = WAVEFORM_SIZES[size];
  const at = Math.min(1, Math.max(0, progress)) * width;
  const { bars, dots } = placeBars({ at, levels: levels ?? [], size, width });
  return (
    <svg
      aria-hidden="true"
      className={cn("block w-full min-w-0 overflow-visible", className)}
      height={height}
      ref={measure}
    >
      {ready && !fadesIn ? null : (
        <Bars
          bars={dots}
          className={cn(
            "transition-opacity duration-0",
            ready && "opacity-0 delay-(--e-dur-2)"
          )}
          size={size}
        />
      )}
      {ready ? (
        <Bars bars={bars} className={cn(fadesIn && "e-fade-in")} size={size} />
      ) : null}
      {head && width > 0 ? <Playhead height={height} x={at} /> : null}
    </svg>
  );
}
