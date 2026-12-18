import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { invoke } from "@tauri-apps/api/core";
import {
  type LastRecording,
  retryLastDictation,
  useLastRecording,
} from "@/features/dictate/last-dictation/use-last-dictation";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import {
  entrySourceId,
  usePlaybackStore,
  useSourcePlayback,
  useStopPlaybackOnUnmount,
} from "@/features/playback/playback-store";
import { useWaveformPeaks } from "@/features/playback/waveform/use-waveform-peaks";
import { WaveScrubber } from "@/features/playback/waveform/wave-scrubber";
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
  <span className="type-section-desc e-fade-in flex-1 text-e-fg-3">{text}</span>
);

type Playable = Extract<LastRecording, { status: "ready" }>;

const NO_RECORDING = { duration: 0, entryId: -1, src: null } as const;

// While the dictation and its recording are read, the same row stands in: a quiet button and a row of dots.
const LastDictationPlayer = ({ recording }: { recording: Playable | null }) => {
  const { duration, entryId, src } = recording ?? NO_RECORDING;
  const sourceId = entrySourceId(entryId);
  const playback = useSourcePlayback(sourceId);
  const toggle = usePlaybackStore((state) => state.toggle);
  const seek = usePlaybackStore((state) => state.seek);
  const levels = useWaveformPeaks(src);
  const length = playback.duration || duration;
  const started = playback.playing || playback.position > 0;
  const time = started ? playback.position : length;
  const play = () => {
    if (src !== null) {
      toggle({ id: sourceId, src }).catch(() => undefined);
    }
  };
  const seekTo = (seconds: number) => {
    if (src !== null) {
      seek({ id: sourceId, src }, seconds);
    }
  };
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3.5">
      <Button
        aria-label={
          playback.playing
            ? "Pause your last dictation"
            : "Play your last dictation"
        }
        disabled={src === null}
        iconOnly
        onClick={play}
        size="md"
        variant="surface"
      >
        <DotIcon name={playback.playing ? "pause" : "play"} />
      </Button>
      <WaveScrubber
        className="flex-1"
        duration={length}
        levels={levels}
        onSeek={seekTo}
        playing={playback.playing}
        position={playback.position}
        size="strip"
        time={src === null ? null : time}
      />
      <span className="type-section-desc font-medium text-e-fg-1">
        Your last dictation
      </span>
    </div>
  );
};

const StripContent = ({ recording }: { recording: LastRecording }) => {
  switch (recording.status) {
    case "error":
      return (
        <CouldntLoad
          detail={recording.detail}
          layout="inline"
          onRetry={retryLastDictation}
          subject="your last dictation"
        />
      );
    case "none":
      return <Note text="Your dictations play back here." />;
    case "missing":
      return <Note text="The recording of your last dictation is gone." />;
    default:
      return (
        <LastDictationPlayer
          recording={recording.status === "ready" ? recording : null}
        />
      );
  }
};

export function LastDictationStrip() {
  const recording = useLastRecording();
  useStopPlaybackOnUnmount();
  return (
    <div className="flex min-h-9 items-center gap-3.5 px-6">
      <StripContent recording={recording} />
      <RecordNewButton />
    </div>
  );
}
