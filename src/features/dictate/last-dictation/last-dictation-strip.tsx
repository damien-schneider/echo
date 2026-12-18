import { Button } from "@ctrl-ui/react/ui/button";
import { invoke } from "@tauri-apps/api/core";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  retryLastDictation,
  useLastDictation,
} from "@/features/dictate/last-dictation/use-last-dictation";
import type { HistoryEntry } from "@/features/history/feed/history-schemas";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { PlaybackTime } from "@/features/playback/play-capsule";
import {
  entrySourceId,
  usePlaybackStore,
  useSourcePlayback,
  useStopPlaybackOnUnmount,
} from "@/features/playback/playback-store";
import { useRecordingInfo } from "@/features/playback/recordings";
import { useWaveformPeaks } from "@/features/playback/waveform/use-waveform-peaks";
import { Waveform } from "@/features/playback/waveform/waveform";
import type { Load } from "@/lib/async/load-state";
import { reportFailure } from "@/lib/async/report-failure";

const startRecording = async () => {
  try {
    await invoke("start_transcription_from_overlay");
  } catch (error) {
    reportFailure("start recording", error);
  }
};

const RecordNewButton = () => (
  <Button onClick={startRecording} size="md" variant="surface">
    <DotIcon name="microphone" />
    Record new
  </Button>
);

const Note = ({ text }: { text: string }) => (
  <span className="flex-1 text-[12.5px] text-e-fg-3">{text}</span>
);

interface PlaybackProps {
  /** Seconds, as read before playing. */
  duration: number;
  entryId: number;
  src: string;
}

const LastDictationPlayback = ({ duration, entryId, src }: PlaybackProps) => {
  const sourceId = entrySourceId(entryId);
  const playback = useSourcePlayback(sourceId);
  const toggle = usePlaybackStore((state) => state.toggle);
  const levels = useWaveformPeaks(src);
  const length = playback.duration || duration;
  const started = playback.playing || playback.position > 0;
  return (
    <div className="e-fade-in flex min-w-0 flex-1 items-center gap-3.5">
      <Button
        aria-label={
          playback.playing
            ? "Pause your last dictation"
            : "Play your last dictation"
        }
        iconOnly
        onClick={() => toggle({ id: sourceId, src })}
        size="md"
        variant="surface"
      >
        <DotIcon name={playback.playing ? "pause" : "play"} />
      </Button>
      <Waveform
        className="flex-1"
        levels={levels}
        progress={started && length > 0 ? playback.position / length : 0}
        size="strip"
      />
      <PlaybackTime
        className="text-e-fg-3"
        seconds={started ? playback.position : length}
      />
      <span className="font-medium text-[12.5px] text-e-fg-1">
        Your last dictation
      </span>
    </div>
  );
};

const LastRecording = ({
  entryId,
  fileName,
}: {
  entryId: number;
  fileName: string;
}) => {
  const info = useRecordingInfo(fileName);
  if (info === undefined) {
    return <span className="flex-1" />;
  }
  if (info.status === "missing") {
    return <Note text="The recording of your last dictation is gone." />;
  }
  return (
    <LastDictationPlayback
      duration={info.duration}
      entryId={entryId}
      src={info.src}
    />
  );
};

const stripContent = (lastDictation: Load<HistoryEntry | null>) => {
  if (lastDictation.status === "error") {
    return (
      <CouldntLoad
        detail={lastDictation.detail}
        layout="inline"
        onRetry={retryLastDictation}
        subject="your last dictation"
      />
    );
  }
  if (lastDictation.status === "loading") {
    return <span className="flex-1" />;
  }
  const entry = lastDictation.data;
  return entry ? (
    <LastRecording
      entryId={entry.id}
      fileName={entry.file_name}
      key={entry.id}
    />
  ) : (
    <Note text="Your dictations play back here." />
  );
};

/** Top of every Dictate page: replay the last dictation or start a new one. */
export function LastDictationStrip() {
  const lastDictation = useLastDictation();
  useStopPlaybackOnUnmount();
  return (
    <div className="flex min-h-9 items-center gap-3.5 px-6">
      {stripContent(lastDictation)}
      <RecordNewButton />
    </div>
  );
}
