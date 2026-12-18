import { cn } from "@ctrl-ui/react/lib/cn";
import {
  BAR_GAP,
  resampleLevels,
  waveformLayout,
} from "@/features/playback/waveform/waveform-layout";
import { useElementWidth } from "@/hooks/use-element-width";

const WAVEFORM_SIZES = {
  row: { bars: 72, height: 30 },
  strip: { bars: 72, height: 24 },
} as const;

type WaveformSize = keyof typeof WAVEFORM_SIZES;

const PLAYHEAD_ROOM = 6;

// Bars grow to their height once the peaks are read; the played colour follows the playhead.
const BAR_MOTION =
  "[transition:height_var(--e-dur-3)_var(--e-ease-out),y_var(--e-dur-3)_var(--e-ease-out),fill_var(--e-dur-1)_var(--e-ease-out)]";

interface WaveformProps {
  className?: string;
  /** Peaks 0–1 at any resolution; while unknown or unreadable, a row of dots in the same footprint. */
  levels: readonly number[] | null | undefined;
  playhead?: boolean;
  /** 0–1: bars before this point are lit. */
  progress: number;
  size: WaveformSize;
}

interface BarsOptions {
  at: number;
  barWidth: number;
  count: number;
  levels: WaveformProps["levels"];
  room: number;
}

// Unknown levels resample to zeros, which draw as round dots.
const placeBars = ({ at, barWidth, count, levels, room }: BarsOptions) =>
  resampleLevels(levels ?? [], count).map((level, slot) => ({
    height: Math.max(barWidth, level * room),
    id: `bar-${slot}`,
    lit: (slot + 0.5) / count < at,
    x: slot * (barWidth + BAR_GAP),
  }));

export function Waveform({
  className,
  levels,
  playhead = false,
  progress,
  size,
}: WaveformProps) {
  const { measure, width } = useElementWidth<SVGSVGElement>();
  const { bars, height } = WAVEFORM_SIZES[size];
  const { barWidth, count } = waveformLayout(width, bars);
  const room = playhead ? height - PLAYHEAD_ROOM : height;
  const at = Math.min(1, Math.max(0, progress));
  const shown =
    width > 0 ? placeBars({ at, barWidth, count, levels, room }) : [];
  return (
    <svg
      aria-hidden="true"
      className={cn("block w-full min-w-0 overflow-visible", className)}
      height={height}
      ref={measure}
    >
      {shown.map((bar) => (
        <rect
          className={cn(BAR_MOTION, bar.lit ? "fill-e-lit" : "fill-e-fill-3")}
          height={bar.height}
          key={bar.id}
          rx={barWidth / 2}
          width={barWidth}
          x={bar.x}
          y={(height - bar.height) / 2}
        />
      ))}
      {playhead && width > 0 ? (
        <rect
          className="fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          height={height}
          rx={1}
          width={2}
          x={Math.round(at * width) - 1}
        />
      ) : null}
    </svg>
  );
}
