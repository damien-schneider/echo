import { cn } from "@ctrl-ui/react/lib/cn";
import { useState } from "react";
import { LeadGlyph } from "@/features/entry-list/list-row";
import { PlaybackTime, PlayCapsule } from "@/features/playback/play-capsule";
import {
  entrySourceId,
  usePlaybackStore,
  useSourcePlayback,
} from "@/features/playback/playback-store";
import { useRecordingInfo } from "@/features/playback/recordings";
import { SeekSurface } from "@/features/playback/waveform/seek-surface";
import { useWaveformPeaks } from "@/features/playback/waveform/use-waveform-peaks";
import { Waveform } from "@/features/playback/waveform/waveform";

interface DictationProps {
  entryId: number;
  fileName: string;
}

/** Its kind glyph until the recording is read, or when it is gone. */
export function DictationLead({ entryId, fileName }: DictationProps) {
  const info = useRecordingInfo(fileName);
  const sourceId = entrySourceId(entryId);
  const playback = useSourcePlayback(sourceId);
  const toggle = usePlaybackStore((state) => state.toggle);
  if (info?.status !== "ready") {
    return <LeadGlyph glyph="microphone" label="Dictation" />;
  }
  // Lengths are read one by one after the list shows, so the pill fades in over the glyph's place.
  return (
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
  );
}

interface ScrubberRowProps {
  duration: number;
  levels: ReturnType<typeof useWaveformPeaks>;
  onSeek: (seconds: number) => void;
  position: number;
}

// The time shows where the pointer would seek to while it hovers.
const ScrubberRow = ({
  duration,
  levels,
  onSeek,
  position,
}: ScrubberRowProps) => {
  const [hovered, setHovered] = useState<number | null>(null);
  return (
    <div className="flex items-center gap-2.5 px-1.5 pt-[13px] pb-1.5">
      <SeekSurface
        className="min-w-0 flex-1"
        duration={duration}
        onHover={setHovered}
        onSeek={onSeek}
        position={position}
      >
        <Waveform
          levels={levels}
          playhead
          progress={duration > 0 ? position / duration : 0}
          size="row"
        />
      </SeekSurface>
      <PlaybackTime
        className={cn(
          "transition-colors duration-(--e-dur-1)",
          hovered === null ? "text-e-fg-3" : "text-e-fg-1"
        )}
        seconds={hovered ?? duration}
      />
    </div>
  );
};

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
        <ScrubberRow
          duration={duration}
          levels={levels}
          onSeek={(seconds) => seek({ id: sourceId, src }, seconds)}
          position={playback.position}
        />
      </div>
    </div>
  );
}
