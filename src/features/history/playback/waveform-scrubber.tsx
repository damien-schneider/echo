import type { KeyboardEvent, PointerEvent } from "react";
import { playbackTime } from "@/features/history/feed/history-time";
import { usePlaybackStore } from "@/features/history/playback/playback-store";
import { WAVEFORM_BARS } from "@/features/history/playback/waveform-peaks";
import { cn } from "@/lib/utils";

const HEIGHT = 30;
const BAR_ROOM = HEIGHT - 6;
const MIN_BAR = 3;
const PENDING_LEVEL = 0.12;
const KEY_STEP_SECONDS = 5;
const SLOT_PERCENT = 100 / WAVEFORM_BARS;

const barsOf = (levels: readonly number[]) =>
  levels.map((level, slot) => ({
    center: (slot + 0.5) / levels.length,
    height: Math.max(MIN_BAR, level * BAR_ROOM),
    id: `bar-${slot}`,
    x: `${slot * SLOT_PERCENT}%`,
  }));

const fractionAt = (event: PointerEvent<HTMLDivElement>) => {
  const box = event.currentTarget.getBoundingClientRect();
  return box.width > 0 ? (event.clientX - box.left) / box.width : 0;
};

/** Played bars lit, the rest dim, with a glowing playhead. */
function WaveformBars({
  levels,
  progress,
}: {
  levels: readonly number[];
  progress: number;
}) {
  return (
    <svg
      aria-hidden="true"
      className="block size-full overflow-visible"
      height={HEIGHT}
    >
      {barsOf(levels).map((bar) => (
        <rect
          className={cn(bar.center < progress ? "fill-e-lit" : "fill-e-fill-3")}
          height={bar.height}
          key={bar.id}
          rx={1.5}
          width={`${SLOT_PERCENT / 2}%`}
          x={bar.x}
          y={(HEIGHT - bar.height) / 2}
        />
      ))}
      <rect
        className="fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
        height={HEIGHT}
        rx={1}
        transform="translate(-1 0)"
        width={2}
        x={`${progress * 100}%`}
      />
    </svg>
  );
}

/** Bars of the playing recording; drag or arrow keys move the playhead. */
export function WaveformScrubber() {
  const peaks = usePlaybackStore((state) => state.peaks);
  const position = usePlaybackStore((state) => state.position);
  const duration = usePlaybackStore((state) => state.duration);
  const seek = usePlaybackStore((state) => state.seek);
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;
  const levels =
    peaks ?? Array.from({ length: WAVEFORM_BARS }, () => PENDING_LEVEL);
  const seekBy = (seconds: number) => {
    if (duration > 0) {
      seek((position + seconds) / duration);
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      seekBy(event.key === "ArrowRight" ? KEY_STEP_SECONDS : -KEY_STEP_SECONDS);
    }
  };
  return (
    <div className="flex items-center gap-2.5 pt-1.5 pb-0.5">
      <div
        aria-label="Playback position"
        aria-valuemax={Math.round(duration)}
        aria-valuemin={0}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${playbackTime(position)} of ${playbackTime(duration)}`}
        className="h-[30px] min-w-0 flex-1 cursor-pointer touch-none rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-e-edge-strong"
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          seek(fractionAt(event));
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            seek(fractionAt(event));
          }
        }}
        role="slider"
        tabIndex={0}
      >
        <WaveformBars levels={levels} progress={progress} />
      </div>
      <span className="font-mono text-[11px] text-e-fg-3 tabular-nums">
        {playbackTime(duration)}
      </span>
    </div>
  );
}
