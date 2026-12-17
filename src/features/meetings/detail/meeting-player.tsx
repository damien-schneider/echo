import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { PlaybackTimeline } from "@/features/meetings/detail/playback-timeline";
import type { MeetingAudio } from "@/features/meetings/detail/use-meeting-audio";
import type { SpeakerLane } from "@/features/meetings/lib/speakers";
import { MonoLabel } from "@/features/settings/mono-label";
import { formatClock } from "@/lib/utils/time-format";

interface MeetingPlayerProps {
  audio: MeetingAudio;
  lanes: readonly SpeakerLane[];
}

export const MeetingPlayer = ({ audio, lanes }: MeetingPlayerProps) => {
  const unavailable = audio.load !== "ready";
  return (
    <section aria-label="Recording" className="flex flex-col gap-3.5 px-6">
      <audio {...audio.audioProps} className="hidden">
        <track kind="captions" />
      </audio>
      <div className="flex items-center gap-3.5">
        <Button
          aria-label={audio.playing ? "Pause" : "Play"}
          disabled={unavailable}
          iconOnly
          onClick={audio.toggle}
          shape="circle"
          size="lg"
          variant="surface"
        >
          <DotIcon name={audio.playing ? "pause" : "play"} />
        </Button>
        <p className="flex items-end gap-2">
          <span className="font-bold font-dot text-[34px] text-e-fg-1 tabular-nums leading-none">
            {formatClock(audio.positionMs / 1000)}
          </span>
          <span className="pb-1">
            <MonoLabel tone="faint">
              of {formatClock(audio.durationMs / 1000)}
            </MonoLabel>
          </span>
        </p>
        {audio.load === "missing" ? (
          <MonoLabel className="ml-auto" tone="faint">
            Audio not kept
          </MonoLabel>
        ) : null}
      </div>
      <PlaybackTimeline
        durationMs={audio.durationMs}
        lanes={lanes}
        onSeek={(ms) => audio.seek(ms)}
        positionMs={audio.positionMs}
      />
    </section>
  );
};
