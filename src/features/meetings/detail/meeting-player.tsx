import { PlaybackTimeline } from "@/features/meetings/detail/playback-timeline";
import type { MeetingAudio } from "@/features/meetings/detail/use-meeting-audio";
import type { SpeakerLane } from "@/features/meetings/lib/speakers";
import { DotPlayButton } from "@/features/playback/dot-play-button";
import { formatClock } from "@/lib/utils/time-format";

interface MeetingPlayerProps {
  audio: MeetingAudio;
  lanes: readonly SpeakerLane[];
}

export const MeetingPlayer = ({ audio, lanes }: MeetingPlayerProps) => (
  <section aria-label="Recording" className="flex flex-col gap-3.5 px-6">
    <audio {...audio.audioProps} className="hidden">
      <track kind="captions" />
    </audio>
    <div className="flex items-center gap-3.5">
      <DotPlayButton
        disabled={audio.load !== "ready"}
        label={audio.playing ? "Pause" : "Play"}
        onClick={audio.toggle}
        playing={audio.playing}
      />
      <p className="flex items-end gap-2">
        <span className="font-bold font-dot text-[34px] text-e-fg-1 tabular-nums leading-none">
          {formatClock(audio.positionMs / 1000)}
        </span>
        <span className="pb-1 text-[12px] text-e-fg-3 tabular-nums">
          of {formatClock(audio.durationMs / 1000)}
        </span>
      </p>
      {audio.load === "missing" ? (
        <span className="type-row-desc ml-auto text-e-fg-3">
          The audio was not kept.
        </span>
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
