import { cn } from "@ctrl-ui/react/lib/cn";
import { useState } from "react";
import { PlaybackTime } from "@/features/playback/play-capsule";
import { SeekSurface } from "@/features/playback/waveform/seek-surface";
import { Waveform } from "@/features/playback/waveform/waveform";
import {
  WAVEFORM_SIZES,
  type WaveformSize,
} from "@/features/playback/waveform/waveform-layout";

interface WaveScrubberProps {
  className?: string;
  /** Seconds; 0 while unknown, which leaves the waveform unseekable. */
  duration: number;
  levels: readonly number[] | null | undefined;
  onSeek: (seconds: number) => void;
  playing: boolean;
  /** Seconds. */
  position: number;
  size: WaveformSize;
  /** Seconds the label shows while the pointer is elsewhere; null keeps its place empty. */
  time: number | null;
}

const fractionPlayed = (position: number, duration: number) =>
  duration > 0 ? position / duration : 0;

/** A recording's waveform to click, drag or arrow through; the label shows the time under the pointer. */
export function WaveScrubber({
  className,
  duration,
  levels,
  onSeek,
  playing,
  position,
  size,
  time,
}: WaveScrubberProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  // Before anything plays, a strip rests all lit, as designed; a row's playhead always shows where it is.
  const resting = !(WAVEFORM_SIZES[size].head || playing || position > 0);
  return (
    <div
      className={cn(
        "flex min-w-0 items-center",
        size === "strip" ? "gap-3.5" : "gap-2.5",
        className
      )}
    >
      <SeekSurface
        className="min-w-0 flex-1"
        duration={duration}
        onHover={setHovered}
        onSeek={onSeek}
        position={position}
      >
        <Waveform
          levels={levels}
          progress={resting ? 1 : fractionPlayed(position, duration)}
          size={size}
        />
      </SeekSurface>
      <PlaybackTime
        className={cn(
          "transition-[color,opacity] duration-(--e-dur-1) ease-(--e-ease-out)",
          hovered === null ? "text-e-fg-3" : "text-e-fg-1",
          time === null && "opacity-0"
        )}
        seconds={hovered ?? time ?? 0}
      />
    </div>
  );
}
