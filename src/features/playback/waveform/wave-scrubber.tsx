import { DotWaveform } from "@/features/playback/dots/dot-waveform";
import { SeekSurface } from "@/features/playback/waveform/seek-surface";

interface WaveScrubberProps {
  /** Seconds; 0 while unknown, which leaves the waveform unseekable. */
  duration: number;
  levels: readonly number[] | null | undefined;
  onSeek: (seconds: number) => void;
  playing: boolean;
  /** Seconds. */
  position: number;
}

/** A recording's waveform to click, drag or arrow through: whole until it starts, then lit up to the playhead. */
export function WaveScrubber({
  duration,
  levels,
  onSeek,
  playing,
  position,
}: WaveScrubberProps) {
  const isStarted = duration > 0 && (playing || position > 0);
  return (
    <SeekSurface duration={duration} onSeek={onSeek} position={position}>
      {(hoveredAt) => (
        <DotWaveform
          hoveredAt={hoveredAt}
          levels={levels}
          progress={isStarted ? position / duration : 1}
        />
      )}
    </SeekSurface>
  );
}
