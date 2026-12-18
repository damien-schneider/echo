import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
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

interface MeetingPlayerProps {
  lanes: readonly SpeakerLane[];
  /** Seconds, from the meeting's record until the audio says otherwise. */
  length: number;
  recording: Load<string | null>;
  /** Null until the recording is found, or when it was not kept. */
  source: PlaybackSource | null;
  sourceId: string;
}

export const MeetingPlayer = ({
  length,
  lanes,
  recording,
  source,
  sourceId,
}: MeetingPlayerProps) => {
  const playback = useSourcePlayback(sourceId);
  const toggle = usePlaybackStore((s) => s.toggle);
  const seek = usePlaybackStore((s) => s.seek);
  const duration = playback.duration || length;
  const missing = missingAudioLabel(recording);
  return (
    <section aria-label="Recording" className="flex flex-col gap-3.5 px-6">
      <div className="flex items-center gap-3.5">
        <Button
          aria-label={playback.playing ? "Pause" : "Play"}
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
          <DotIcon name={playback.playing ? "pause" : "play"} />
        </Button>
        <p className="flex items-end gap-2">
          <span className="font-bold font-dot text-[34px] text-e-fg-1 tabular-nums leading-none">
            {formatClock(playback.position)}
          </span>
          <span className="pb-1">
            <MonoLabel tone="faint">of {formatClock(duration)}</MonoLabel>
          </span>
        </p>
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
};
