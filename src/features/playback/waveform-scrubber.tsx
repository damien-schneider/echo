import { DotWaveform } from "@/features/playback/dot-waveform";
import { usePlaybackStore } from "@/features/playback/playback-store";
import { SeekSlider } from "@/features/playback/seek-slider";

/** Waveform of the loaded recording, whole until it starts, then lit up to the playhead. */
export function WaveformScrubber() {
  const peaks = usePlaybackStore((state) => state.peaks);
  const position = usePlaybackStore((state) => state.position);
  const duration = usePlaybackStore((state) => state.duration);
  const seek = usePlaybackStore((state) => state.seek);
  const isStarted = usePlaybackStore(
    (state) => state.duration > 0 && (state.playing || state.position > 0)
  );
  return (
    <SeekSlider length={duration} onSeek={seek} position={position}>
      {(hoveredAt) => (
        <DotWaveform
          hoveredAt={hoveredAt}
          levels={peaks}
          progress={isStarted ? position / duration : 1}
        />
      )}
    </SeekSlider>
  );
}
