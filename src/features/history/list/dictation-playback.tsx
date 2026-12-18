import { cn } from "@ctrl-ui/react/lib/cn";
import { useState } from "react";
import { LeadGlyph } from "@/features/entry-list/list-row";
import { PlayCapsule } from "@/features/playback/play-capsule";
import {
  entrySourceId,
  usePlaybackStore,
  useSourcePlayback,
} from "@/features/playback/playback-store";
import { useRecordingInfo } from "@/features/playback/recordings";
import { useWaveformPeaks } from "@/features/playback/waveform/use-waveform-peaks";
import { WaveScrubber } from "@/features/playback/waveform/wave-scrubber";

interface DictationProps {
  entryId: number;
  fileName: string;
}

/** Its kind glyph until the recording is read, or when it is gone; the play pill fades in over it. */
export function DictationLead({ entryId, fileName }: DictationProps) {
  const info = useRecordingInfo(fileName);
  const sourceId = entrySourceId(entryId);
  const playback = useSourcePlayback(sourceId);
  const toggle = usePlaybackStore((state) => state.toggle);
  const ready = info?.status === "ready";
  // One cell for both, so the glyph fades out under the pill instead of leaving a blank frame.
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
        <span className="e-fade-in flex">
          <PlayCapsule
            label={playback.playing ? "Pause recording" : "Play recording"}
            onClick={() => toggle({ id: sourceId, src: info.src })}
            playing={playback.playing}
            seconds={
              playback.loaded && playback.position > 0
                ? playback.position
                : info.duration
            }
          />
        </span>
      ) : null}
    </span>
  );
}

export function DictationScrubber({ entryId, fileName }: DictationProps) {
  const info = useRecordingInfo(fileName);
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
  if (!opened || src === null || info?.status !== "ready") {
    return null;
  }
  const duration = playback.duration || info.duration;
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
      <div className="-mx-1.5 min-h-0 overflow-hidden">
        <WaveScrubber
          className="px-1.5 pt-[13px] pb-1.5"
          duration={duration}
          levels={levels}
          onSeek={(seconds) => seek({ id: sourceId, src }, seconds)}
          playing={playback.playing}
          position={playback.position}
          size="row"
          time={duration}
        />
      </div>
    </div>
  );
}
