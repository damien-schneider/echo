import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { playbackTime } from "@/features/history/feed/history-time";
import { usePlaybackStore } from "@/features/history/playback/playback-store";

interface PlayCapsuleProps {
  duration: number;
  entryId: number;
  src: string;
}

/** Play/pause pill showing the recording's length, or the playhead once it is loaded. */
export function PlayCapsule({ entryId, src, duration }: PlayCapsuleProps) {
  const isLoaded = usePlaybackStore((state) => state.entryId === entryId);
  const playing = usePlaybackStore(
    (state) => state.entryId === entryId && state.playing
  );
  const position = usePlaybackStore((state) => state.position);
  const toggle = usePlaybackStore((state) => state.toggle);
  return (
    <Button
      aria-label={playing ? "Pause recording" : "Play recording"}
      onClick={() => toggle(entryId, src)}
      size="sm"
      variant={playing ? "solid" : "surface"}
    >
      <DotIcon name={playing ? "pause" : "play"} />
      <span className="font-medium font-mono text-[11px] tabular-nums tracking-[-0.1px]">
        {playbackTime(isLoaded && position > 0 ? position : duration)}
      </span>
    </Button>
  );
}
