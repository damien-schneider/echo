import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { PlaybackTimeline } from "@/features/meetings/detail/playback-timeline";
import type { SpeakerLane } from "@/features/meetings/lib/speakers";
import { missingAudioLabel } from "@/features/meetings/shared/meeting-recording";
import {
  type PlaybackSource,
  usePlaybackStore,
  useSourcePlayback,
} from "@/features/playback/playback-store";
import { MonoLabel } from "@/features/settings/mono-label";
import type { Load } from "@/lib/async/load-state";
import { formatClock } from "@/lib/utils/time-format";

const PlayerClock = ({
  duration,
  position,
}: {
  duration: number;
  position: number;
}) => (
  <p className="flex items-end gap-2">
    <span className="type-clock text-e-fg-1">{formatClock(position)}</span>
    <span className="pb-1">
      <MonoLabel tone="faint">of {formatClock(duration)}</MonoLabel>
    </span>
  </p>
);

interface PlayToggleProps {
  playing: boolean;
  source: PlaybackSource | null;
}

const PlayToggle = ({ playing, source }: PlayToggleProps) => {
  const toggle = usePlaybackStore((state) => state.toggle);
  return (
    <Button
      aria-label={playing ? "Pause" : "Play"}
      disabled={source === null}
      iconOnly
      onClick={() => {
        if (source) {
          toggle(source);
        }
      }}
      shape="circle"
      size="lg"
      variant="surface"
    >
      <DotIcon name={playing ? "pause" : "play"} />
    </Button>
  );
};

interface MeetingPlayerProps {
  lanes: readonly SpeakerLane[];
  /** Seconds, from the meeting's record until the audio says otherwise. */
  length: number;
  recording: Load<string | null>;
  /** Null until the recording is found, or when it was not kept. */
  source: PlaybackSource | null;
  sourceId: string;
}

export function MeetingPlayer({
  length,
  lanes,
  recording,
  source,
  sourceId,
}: MeetingPlayerProps) {
  const playback = useSourcePlayback(sourceId);
  const seek = usePlaybackStore((state) => state.seek);
  const duration = playback.duration || length;
  const missing = missingAudioLabel(recording);
  return (
    <section aria-label="Recording" className="flex flex-col gap-3.5 px-6">
      <div className="flex items-center gap-3.5">
        <PlayToggle playing={playback.playing} source={source} />
        <PlayerClock duration={duration} position={playback.position} />
        {missing ? (
          <MonoLabel className="ml-auto" tone="faint">
            {missing}
          </MonoLabel>
        ) : null}
      </div>
      <PlaybackTimeline
        disabled={source === null}
        duration={duration}
        lanes={lanes}
        onSeek={(seconds) => {
          if (source) {
            seek(source, seconds);
          }
        }}
        position={playback.position}
      />
    </section>
  );
}
