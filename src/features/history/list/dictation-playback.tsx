import { cn } from "@ctrl-ui/react/lib/cn";
import { useState } from "react";
import { LeadGlyph } from "@/features/entry-list/list-row";
import { DotPlayButton } from "@/features/playback/dots/dot-play-button";
import {
  entrySourceId,
  usePlaybackStore,
  useSourcePlayback,
} from "@/features/playback/playback-store";
import { useRecordingInfo } from "@/features/playback/recordings";
import { useWaveformPeaks } from "@/features/playback/waveform/use-waveform-peaks";
import { WaveScrubber } from "@/features/playback/waveform/wave-scrubber";
import { formatClock } from "@/lib/utils/time-format";

interface DictationProps {
  entryId: number;
  fileName: string;
}

/** Seconds of its recording; 0 while unknown. */
export const useDictationLength = ({ entryId, fileName }: DictationProps) => {
  const info = useRecordingInfo(fileName);
  const sourceId = entrySourceId(entryId);
  const playerLength = usePlaybackStore((state) =>
    state.sourceId === sourceId ? state.duration : 0
  );
  const probedLength = info?.status === "ready" ? info.duration : 0;
  return playerLength || probedLength;
};

/** Its kind glyph until the recording is read, or when it is gone; the play button fades in over it. */
export function DictationLead({ entryId, fileName }: DictationProps) {
  const info = useRecordingInfo(fileName);
  const sourceId = entrySourceId(entryId);
  const playing = usePlaybackStore(
    (state) => state.sourceId === sourceId && state.playing
  );
  const toggle = usePlaybackStore((state) => state.toggle);
  const ready = info?.status === "ready";
  // One cell for both, so the glyph fades out under the button instead of leaving a blank frame.
  return (
    <span className="grid *:col-start-1 *:row-start-1">
      <LeadGlyph
        className={cn(
          "transition-opacity duration-(--e-dur-1) ease-(--e-ease-in)",
          ready && "opacity-0"
        )}
        glyph="microphone"
        label={ready ? undefined : "Dictation"}
      />
      {ready ? (
        <span className="e-fade-in">
          <DotPlayButton
            label={playing ? "Pause recording" : "Play recording"}
            onClick={() => toggle({ id: sourceId, src: info.src })}
            playing={playing}
          />
        </span>
      ) : null}
    </span>
  );
}

export function DictationScrubber({ entryId, fileName }: DictationProps) {
  const info = useRecordingInfo(fileName);
  const duration = useDictationLength({ entryId, fileName });
  const sourceId = entrySourceId(entryId);
  const playback = useSourcePlayback(sourceId);
  const seek = usePlaybackStore((state) => state.seek);
  const [opened, setOpened] = useState(false);
  // Stays mounted once played, so it can close as smoothly as it opened.
  if (playback.loaded && !opened) {
    setOpened(true);
  }
  const src = info?.status === "ready" ? info.src : null;
  const levels = useWaveformPeaks(opened ? src : null);
  if (!opened || src === null) {
    return null;
  }
  return (
    <div
      className={cn(
        "grid starting:grid-rows-[0fr] starting:opacity-0 transition-[grid-template-rows,opacity] duration-(--e-dur-3) ease-(--e-ease-out)",
        playback.loaded
          ? "grid-rows-[1fr] opacity-100"
          : "grid-rows-[0fr] opacity-0"
      )}
      inert={!playback.loaded}
    >
      {/* the bleed keeps the waveform's focus ring inside the clip */}
      <div className="-mx-1.5 min-h-0 overflow-hidden">
        <div className="flex items-center gap-2.5 px-1.5 pt-[13px] pb-1.5">
          <WaveScrubber
            duration={duration}
            levels={levels}
            onSeek={(seconds) => seek({ id: sourceId, src }, seconds)}
            playing={playback.playing}
            position={playback.position}
          />
          <span className="type-time text-e-fg-3">
            {formatClock(playback.position)}
          </span>
        </div>
      </div>
    </div>
  );
}
